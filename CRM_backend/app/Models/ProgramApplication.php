<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProgramApplication extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'application_date' => 'date:Y-m-d',
        'completed_at' => 'datetime',
        'withdrawn_at' => 'datetime',
        'reviewed_at' => 'datetime',
    ];

    public const STATUS_APPLIED = 'Applied';
    public const STATUS_ACCEPTED = 'Accepted/Enrolled';
    public const STATUS_COMPLETED = 'Completed';
    public const STATUS_WITHDRAWN = 'Withdrawn';

    public const VALID_STATUSES = [
        self::STATUS_APPLIED,
        self::STATUS_ACCEPTED,
        self::STATUS_COMPLETED,
        self::STATUS_WITHDRAWN,
    ];

    public function program(): BelongsTo
    {
        return $this->belongsTo(Program::class, 'program_id');
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'account_id');
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class, 'contact_id');
    }

    public function opportunity(): BelongsTo
    {
        return $this->belongsTo(Opportunity::class, 'opportunity_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by_user_id');
    }
}
