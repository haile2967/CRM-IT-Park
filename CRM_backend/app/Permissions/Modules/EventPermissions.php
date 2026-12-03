<?php

namespace App\Permissions\Modules;

use App\Permissions\PermissionModuleInterface;

class EventPermissions implements PermissionModuleInterface
{
    public const VIEW = 'events.view';
    public const CREATE = 'events.create';
    public const EDIT = 'events.edit';
    public const DELETE = 'events.delete';
    public const MANAGE_REGISTRATIONS = 'events.manage_registrations';

    public static function group(): string
    {
        return 'Events';
    }

    public static function permissions(): array
    {
        return [
            self::VIEW => 'View scheduled park events, demo days, and participant registrations',
            self::CREATE => 'Schedule new park events and conferences',
            self::EDIT => 'Modify event details, capacity, and status',
            self::DELETE => 'Delete event records',
            self::MANAGE_REGISTRATIONS => 'Register accounts/contacts for events and check in attendees',
        ];
    }
}
