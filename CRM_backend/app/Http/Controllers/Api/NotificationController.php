<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->loadMissing('roles:id,name');

        $baseQuery = Notification::query()->forUser($user);

        $unreadCount = (clone $baseQuery)->where('is_read', false)->count();

        $notifications = (clone $baseQuery)
            ->with(['ticket:id,subject,priority,status'])
            ->orderBy('is_read', 'asc')
            ->orderByDesc('created_at')
            ->limit(20)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'unread_count' => $unreadCount,
                'notifications' => $notifications,
            ],
        ]);
    }

    public function markAsRead(Request $request, Notification $notification): JsonResponse
    {
        $user = $request->user();
        $user->loadMissing('roles:id,name');
        $roleIds = $user->roles->pluck('id')->all();

        $belongsToUser = ((int) $notification->recipient_user_id === (int) $user->id)
            || ($notification->recipient_role_id && in_array((int) $notification->recipient_role_id, $roleIds, true));

        if (!$belongsToUser) {
            return response()->json(['message' => 'Unauthorized notification access.'], 403);
        }

        if (!$notification->is_read) {
            $notification->update([
                'is_read' => true,
                'read_at' => now(),
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => $notification,
        ]);
    }

    public function markAllAsRead(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->loadMissing('roles:id,name');

        Notification::query()
            ->forUser($user)
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        return response()->json([
            'success' => true,
            'message' => 'All notifications marked as read.',
        ]);
    }
}
