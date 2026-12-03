<?php

namespace App\Permissions\Modules;

use App\Permissions\PermissionModuleInterface;

class ActivityPermissions implements PermissionModuleInterface
{
    public const VIEW = 'activities.view';
    public const CREATE = 'activities.create';
    public const EDIT = 'activities.edit';
    public const DELETE = 'activities.delete';

    public static function group(): string
    {
        return 'Activities';
    }

    public static function permissions(): array
    {
        return [
            self::VIEW => 'View scheduled calls, meetings, emails, and tasks across CRM records',
            self::CREATE => 'Schedule new activities and set follow-up reminders',
            self::EDIT => 'Update activity schedules, assignments, and mark tasks completed',
            self::DELETE => 'Delete activity records',
        ];
    }
}
