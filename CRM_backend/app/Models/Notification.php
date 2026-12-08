<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Notification extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'is_read' => 'boolean',
        'sent_at' => 'datetime',
        'read_at' => 'datetime',
    ];

    public function recipientUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recipient_user_id');
    }

    public function recipientRole(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'recipient_role_id');
    }

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class, 'ticket_id');
    }

    public function scopeForUser(Builder $query, User $user): Builder
    {
        $roleIds = $user->roles->pluck('id')->all();

        return $query->where(function ($q) use ($user, $roleIds) {
            $q->where('recipient_user_id', $user->id);
            if (!empty($roleIds)) {
                $q->orWhereIn('recipient_role_id', $roleIds);
            }
        });
    }
}
