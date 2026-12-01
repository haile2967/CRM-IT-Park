<?php

namespace App\Services;

use App\Models\PipelineStage;
use Illuminate\Support\Facades\DB;

class PipelineStageService
{
    // -------------------------------------------------------------------------
    // Create
    // -------------------------------------------------------------------------

    /**
     * Create a new pipeline stage and keep sequence orders contiguous (1..N).
     */
    public function createStage(array $data): PipelineStage
    {
        return DB::transaction(function () use ($data) {
            $requestedOrder = isset($data['display_order']) && $data['display_order'] !== ''
                ? (int) $data['display_order']
                : ((PipelineStage::max('display_order') ?? 0) + 1);

            $stage = PipelineStage::create([
                'stage_name'     => $data['stage_name'],
                'display_order'  => $requestedOrder,
                'is_closed_won'  => $data['is_closed_won'] ?? false,
                'is_closed_lost' => $data['is_closed_lost'] ?? false,
                'is_active'      => true,
            ]);

            $this->resequenceStages($stage, $requestedOrder);

            return $stage->fresh();
        });
    }

    // -------------------------------------------------------------------------
    // Update
    // -------------------------------------------------------------------------

    /**
     * Update mutable fields on an existing stage and re-normalize order if changed.
     */
    public function updateStage(PipelineStage $stage, array $data): PipelineStage
    {
        return DB::transaction(function () use ($stage, $data) {
            $orderChanged = array_key_exists('display_order', $data)
                && $data['display_order'] !== null
                && (int) $data['display_order'] !== (int) $stage->display_order;

            $stage->update(array_filter([
                'stage_name'     => $data['stage_name']     ?? null,
                'display_order'  => $data['display_order']  ?? null,
                'is_closed_won'  => $data['is_closed_won']  ?? null,
                'is_closed_lost' => $data['is_closed_lost'] ?? null,
            ], fn ($v) => $v !== null));

            if ($orderChanged) {
                $this->resequenceStages($stage, (int) $data['display_order']);
            }

            return $stage->fresh();
        });
    }

    // -------------------------------------------------------------------------
    // Activate / Deactivate
    // -------------------------------------------------------------------------

    /**
     * Toggle the active status of a pipeline stage.
     *
     * Deactivating a stage is always safe — existing opportunity records
     * keep their stage_id foreign key intact. The stage simply disappears
     * from active dropdowns for new opportunity transitions.
     */
    public function toggleStatus(PipelineStage $stage, bool $isActive): PipelineStage
    {
        $stage->update(['is_active' => $isActive]);

        return $stage->fresh();
    }

    // -------------------------------------------------------------------------
    // Bulk Reorder
    // -------------------------------------------------------------------------

    /**
     * Bulk-update display_order for multiple stages in one transaction.
     *
     * Accepts an array of [ ['id' => X, 'display_order' => Y], ... ].
     * Runs inside a DB transaction so that either all orders update or none.
     */
    public function reorderStages(array $stages): void
    {
        DB::transaction(function () use ($stages) {
            foreach ($stages as $entry) {
                PipelineStage::where('id', $entry['id'])
                    ->update(['display_order' => $entry['display_order']]);
            }
        });
    }

    // -------------------------------------------------------------------------
    // Delete
    // -------------------------------------------------------------------------

    /**
     * Permanently delete a pipeline stage and re-number remaining stages sequentially (1..N).
     *
     * A stage may only be deleted when no opportunities currently reference it.
     * If opportunities exist the caller should deactivate the stage instead
     * to preserve historical data integrity.
     *
     * @throws \RuntimeException when the stage has linked opportunities.
     */
    public function deleteStage(PipelineStage $stage): void
    {
        $linkedCount = $stage->opportunities()->count();

        if ($linkedCount > 0) {
            throw new \RuntimeException(
                "Cannot delete \"{$stage->stage_name}\" — it has {$linkedCount} linked " .
                ($linkedCount === 1 ? 'opportunity' : 'opportunities') .
                '. Deactivate the stage instead to preserve historical data.'
            );
        }

        DB::transaction(function () use ($stage) {
            $stage->delete();
            $this->resequenceStages();
        });
    }

    /**
     * Re-sequence all pipeline stages cleanly from 1..N without gaps or duplicates.
     */
    public function resequenceStages(?PipelineStage $targetStage = null, ?int $targetPosition = null): void
    {
        $query = PipelineStage::query()
            ->orderBy('display_order')
            ->orderBy('id');

        if ($targetStage !== null && $targetPosition !== null) {
            $ordered = $query->where('id', '!=', $targetStage->id)->get()->all();
            $index = max(0, min(count($ordered), $targetPosition - 1));
            array_splice($ordered, $index, 0, [$targetStage]);
        } else {
            $ordered = $query->get()->all();
        }

        foreach (array_values($ordered) as $idx => $item) {
            $expectedOrder = $idx + 1;
            if ((int) $item->display_order !== $expectedOrder) {
                PipelineStage::where('id', $item->id)->update(['display_order' => $expectedOrder]);
            }
        }
    }
}
