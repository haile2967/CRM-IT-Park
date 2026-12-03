<?php

namespace App\Permissions\Modules;

use App\Permissions\PermissionModuleInterface;

class CommunicationPermissions implements PermissionModuleInterface
{
    public const VIEW = 'communications.view';
    public const CREATE = 'communications.create';
    public const EDIT = 'communications.edit';
    public const DELETE = 'communications.delete';

    public static function group(): string
    {
        return 'Communications';
    }

    public static function permissions(): array
    {
        return [
            self::VIEW => 'View unified customer communication logs (calls, emails, messages, notes)',
            self::CREATE => 'Log inbound and outbound customer communications',
            self::EDIT => 'Modify logged communication notes and outcomes',
            self::DELETE => 'Delete communication log entries',
        ];
    }
}
