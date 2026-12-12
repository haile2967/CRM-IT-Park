<?php

namespace App\Traits;

use App\Services\AuditLogger;
use Illuminate\Database\Eloquent\Model;

trait Auditable
{
    public static function bootAuditable(): void
    {
        static::created(function (Model $model) {
            if (app()->runningInConsole() && !app()->runningUnitTests()) {
                return;
            }

            $ignored = method_exists($model, 'auditIgnoredAttributes')
                ? $model->auditIgnoredAttributes()
                : ['password', 'remember_token'];

            $newValues = array_diff_key($model->getAttributes(), array_flip($ignored));

            AuditLogger::log(
                class_basename($model),
                $model->getKey(),
                'created',
                null,
                null,
                $newValues,
                auth()->id()
            );
        });

        static::updated(function (Model $model) {
            if (app()->runningInConsole() && !app()->runningUnitTests()) {
                return;
            }

            $ignored = array_merge(
                ['updated_at', 'created_at'],
                method_exists($model, 'auditIgnoredAttributes')
                    ? $model->auditIgnoredAttributes()
                    : ['password', 'remember_token']
            );

            $changes = array_diff_key($model->getChanges(), array_flip($ignored));
            if (empty($changes)) {
                return;
            }

            $oldValues = array_intersect_key($model->getOriginal(), $changes);

            AuditLogger::log(
                class_basename($model),
                $model->getKey(),
                'updated',
                null,
                $oldValues,
                $changes,
                auth()->id()
            );
        });

        static::deleted(function (Model $model) {
            if (app()->runningInConsole() && !app()->runningUnitTests()) {
                return;
            }

            $ignored = method_exists($model, 'auditIgnoredAttributes')
                ? $model->auditIgnoredAttributes()
                : ['password', 'remember_token'];

            $oldValues = array_diff_key($model->getOriginal(), array_flip($ignored));

            AuditLogger::log(
                class_basename($model),
                $model->getKey(),
                'deleted',
                null,
                $oldValues,
                null,
                auth()->id()
            );
        });
    }
}
