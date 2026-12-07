<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Activity;
use App\Models\Communication;
use App\Models\Event;
use App\Models\Lead;
use App\Models\Opportunity;
use App\Models\PipelineStage;
use App\Models\Program;
use App\Models\ProgramApplication;
use App\Models\Ticket;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = [];

        // 1. Leads Summary & Lead Sources
        if ($user->can('leads.view')) {
            $leadsBase = Lead::query()->visibleTo($user);
            $totalLeads = (clone $leadsBase)->count();
            $convertedLeads = (clone $leadsBase)->where('status', Lead::STATUS_CONVERTED)->count();

            $bySource = (clone $leadsBase)
                ->leftJoin('lead_sources', 'leads.source_id', '=', 'lead_sources.id')
                ->selectRaw("COALESCE(lead_sources.source_name, 'Direct / Other') as source_name, count(*) as count")
                ->groupBy('lead_sources.source_name')
                ->orderByDesc('count')
                ->limit(6)
                ->get()
                ->map(fn($row) => [
                    'name' => $row->source_name,
                    'count' => (int) $row->count,
                ])->values();

            $data['leads'] = [
                'total' => $totalLeads,
                'new' => (clone $leadsBase)->where('status', Lead::STATUS_NEW)->count(),
                'contacted' => (clone $leadsBase)->where('status', Lead::STATUS_CONTACTED)->count(),
                'qualified' => (clone $leadsBase)->where('status', Lead::STATUS_QUALIFIED)->count(),
                'converted' => $convertedLeads,
                'unqualified' => (clone $leadsBase)->where('status', Lead::STATUS_UNQUALIFIED)->count(),
                'conversion_rate' => $totalLeads > 0 ? round(($convertedLeads / $totalLeads) * 100, 1) : 0,
                'by_source' => $bySource,
            ];
        }

        // 2. Opportunities, Monthly Trend, Win Rate, Avg Deal Size & Top Reps
        if ($user->can('opportunities.view')) {
            $oppBase = Opportunity::query()->visibleTo($user);
            $allVisibleOpps = (clone $oppBase)->with(['owner:id,first_name,last_name,email', 'owner.roles'])->get();
            $openOpps = $allVisibleOpps->where('status', 'open');
            $wonOpps = $allVisibleOpps->where('status', 'closed_won');
            $lostOpps = $allVisibleOpps->where('status', 'closed_lost');

            $closedTotal = $wonOpps->count() + $lostOpps->count();
            $winRate = $closedTotal > 0 ? round(($wonOpps->count() / $closedTotal) * 100, 1) : 0;
            $avgDealSize = $allVisibleOpps->count() > 0 ? round((float) $allVisibleOpps->avg('value'), 2) : 0;

            $wonThisMonth = $wonOpps->filter(function ($o) {
                $dt = $o->closed_at ?? $o->updated_at;
                return $dt && Carbon::parse($dt)->isCurrentMonth();
            });

            $stages = PipelineStage::where('is_active', true)
                ->orderBy('display_order', 'asc')
                ->get();

            $stageBreakdown = $stages->map(function ($stage) use ($allVisibleOpps) {
                $inStage = $allVisibleOpps->where('stage_id', $stage->id);
                return [
                    'stage_id' => $stage->id,
                    'stage_name' => $stage->stage_name,
                    'deals_count' => $inStage->count(),
                    'total_value' => (float) $inStage->sum('value'),
                    'is_closed_won' => (bool) $stage->is_closed_won,
                    'is_closed_lost' => (bool) $stage->is_closed_lost,
                ];
            })->values();

            // Last 6 months pipeline trend (including current month)
            $monthlyTrend = [];
            for ($i = 5; $i >= 0; $i--) {
                $monthStart = now()->subMonths($i)->startOfMonth();
                $monthEnd = now()->subMonths($i)->endOfMonth();
                $inMonth = $allVisibleOpps->filter(function ($o) use ($monthStart, $monthEnd) {
                    $dt = $o->created_at ? Carbon::parse($o->created_at) : null;
                    return $dt && $dt->between($monthStart, $monthEnd);
                });

                $monthlyTrend[] = [
                    'month' => $monthStart->format('M'),
                    'value' => (float) $inMonth->sum('value'),
                    'count' => $inMonth->count(),
                    'won_value' => (float) $inMonth->where('status', 'closed_won')->sum('value'),
                ];
            }

            // Top Sales Reps / BDOs leaderboard
            $topReps = $allVisibleOpps
                ->filter(fn($o) => $o->owner !== null)
                ->groupBy('owner_user_id')
                ->map(function ($deals) {
                    $owner = $deals->first()->owner;
                    $won = $deals->where('status', 'closed_won');
                    $lost = $deals->where('status', 'closed_lost');
                    $closed = $won->count() + $lost->count();
                    $repWinRate = $closed > 0 ? round(($won->count() / $closed) * 100) : 0;
                    $fullName = trim(($owner->first_name ?? '') . ' ' . ($owner->last_name ?? ''));
                    $initials = strtoupper(substr($owner->first_name ?? 'U', 0, 1) . substr($owner->last_name ?? '', 0, 1));

                    return [
                        'user_id' => $owner->id,
                        'name' => $fullName ?: $owner->email,
                        'initials' => $initials,
                        'role' => $owner->roles->first()?->name ?? 'BDO',
                        'won_count' => $won->count(),
                        'total_deals' => $deals->count(),
                        'revenue' => (float) ($won->sum('value') ?: $deals->sum('value')),
                        'win_rate' => $repWinRate,
                    ];
                })
                ->sortByDesc('revenue')
                ->take(5)
                ->values();

            $weightedForecast = (float) $openOpps->sum(fn($o) => ($o->value ?? 0) * (($o->probability ?? 0) / 100));

            $data['opportunities'] = [
                'open_count' => $openOpps->count(),
                'open_value' => (float) $openOpps->sum('value'),
                'total_pipeline_value' => (float) $allVisibleOpps->sum('value'),
                'total_deals_count' => $allVisibleOpps->count(),
                'weighted_forecast' => round($weightedForecast, 2),
                'won_count' => $wonOpps->count(),
                'won_value' => (float) $wonOpps->sum('value'),
                'won_this_month_value' => (float) $wonThisMonth->sum('value'),
                'won_this_month_count' => $wonThisMonth->count(),
                'win_rate' => $winRate,
                'avg_deal_size' => $avgDealSize,
                'by_stage' => $stageBreakdown,
                'monthly_trend' => $monthlyTrend,
                'top_reps' => $topReps,
            ];
        }

        // 3. Corporate Accounts Summary
        if ($user->can('accounts.view')) {
            $accBase = Account::query()->visibleTo($user);
            $byType = (clone $accBase)
                ->join('reference_categories', 'accounts.account_type_id', '=', 'reference_categories.id')
                ->selectRaw('reference_categories.category_name as type_name, count(*) as count')
                ->groupBy('reference_categories.category_name')
                ->get();

            $data['accounts'] = [
                'total' => (clone $accBase)->count(),
                'by_type' => $byType,
            ];
        }

        // 4. Support Tickets & SLA Health
        if ($user->can('tickets.view')) {
            $ticketBase = Ticket::query()->visibleTo($user);
            $openCount = (clone $ticketBase)->where('status', 'open')->count();
            $inProgressCount = (clone $ticketBase)->where('status', 'in_progress')->count();
            $resolvedCount = (clone $ticketBase)->whereIn('status', ['resolved', 'closed'])->count();
            $unassignedCount = (clone $ticketBase)->whereNull('assignee_user_id')->whereIn('status', ['open', 'in_progress'])->count();
            $escalatedCount = (clone $ticketBase)->where('escalated', true)->whereIn('status', ['open', 'in_progress'])->count();

            $attentionTickets = (clone $ticketBase)
                ->with(['account:id,organization_name', 'assignee:id,first_name,last_name'])
                ->whereIn('status', ['open', 'in_progress'])
                ->orderByDesc('escalated')
                ->orderByRaw("CASE priority WHEN 'Urgent' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END ASC")
                ->orderBy('created_at', 'asc')
                ->limit(5)
                ->get(['id', 'subject', 'priority', 'status', 'escalated', 'account_id', 'assignee_user_id', 'created_at']);

            $data['tickets'] = [
                'open' => $openCount,
                'in_progress' => $inProgressCount,
                'resolved' => $resolvedCount,
                'unassigned' => $unassignedCount,
                'escalated' => $escalatedCount,
                'attention_list' => $attentionTickets,
            ];
        }

        // 5. Activities & Tasks
        if ($user->can('activities.view')) {
            $actBase = Activity::query();
            if (!$user->hasRole(['System Administrator', 'CRM Manager'])) {
                $actBase->where('assigned_user_id', $user->id);
            }

            $upcoming = (clone $actBase)
                ->with(['account:id,organization_name', 'lead:id,name'])
                ->whereIn('status', ['planned', 'in_progress'])
                ->orderBy('scheduled_at', 'asc')
                ->limit(5)
                ->get(['id', 'activity_type', 'subject', 'status', 'priority', 'scheduled_at', 'account_id', 'lead_id']);

            $data['activities'] = [
                'planned' => (clone $actBase)->whereIn('status', ['planned', 'in_progress'])->count(),
                'overdue' => (clone $actBase)->whereIn('status', ['planned', 'in_progress'])->whereNotNull('scheduled_at')->where('scheduled_at', '<', now())->count(),
                'completed' => (clone $actBase)->where('status', 'completed')->count(),
                'upcoming' => $upcoming,
            ];
        }

        // 6. Recent Communications
        if ($user->can('communications.view')) {
            $commBase = Communication::query();
            if (!$user->hasRole(['System Administrator', 'CRM Manager'])) {
                $commBase->where('created_by_user_id', $user->id);
            }

            $data['communications'] = [
                'total' => (clone $commBase)->count(),
                'recent' => (clone $commBase)
                    ->with(['account:id,organization_name', 'user:id,first_name,last_name'])
                    ->orderBy('communication_at', 'desc')
                    ->limit(5)
                    ->get(['id', 'communication_type', 'direction', 'subject', 'outcome', 'communication_at', 'account_id', 'created_by_user_id']),
            ];
        }

        // 7. Programs & Events
        if ($user->can('programs.view') || $user->can('events.view')) {
            $data['programs_events'] = [
                'active_programs' => $user->can('programs.view') ? Program::where('is_active', true)->count() : 0,
                'enrolled_participants' => $user->can('programs.view') ? ProgramApplication::where('status', ProgramApplication::STATUS_ACCEPTED)->count() : 0,
                'upcoming_events' => $user->can('events.view')
                    ? Event::whereIn('status', ['scheduled', 'ongoing'])
                        ->withCount(['registrations as registered_count' => fn($q) => $q->where('registration_status', '!=', 'cancelled')])
                        ->orderBy('start_datetime', 'asc')
                        ->limit(4)
                        ->get(['id', 'event_name', 'event_type', 'start_datetime', 'location', 'capacity'])
                    : [],
            ];
        }

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }
}
