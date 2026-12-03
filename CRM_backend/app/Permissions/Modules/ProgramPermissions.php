<?php

namespace App\Permissions\Modules;

use App\Permissions\PermissionModuleInterface;

class ProgramPermissions implements PermissionModuleInterface
{
    public const VIEW = 'programs.view';
    public const CREATE = 'programs.create';
    public const EDIT = 'programs.edit';
    public const DELETE = 'programs.delete';
    public const MANAGE_APPLICATIONS = 'programs.manage_applications';

    public static function group(): string
    {
        return 'Programs';
    }

    public static function permissions(): array
    {
        return [
            self::VIEW => 'View incubation cohorts, training programs, and program applications',
            self::CREATE => 'Create new park incubation, training, or workshop programs',
            self::EDIT => 'Modify program schedules, capacity, and details',
            self::DELETE => 'Delete program records',
            self::MANAGE_APPLICATIONS => 'Enroll accounts, update application status, and link commercial opportunities',
        ];
    }
}
