<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Program extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'is_commercial' => 'boolean',
        'is_active' => 'boolean',
        'capacity' => 'integer',
        'start_date' => 'date:Y-m-d',
        'end_date' => 'date:Y-m-d',
    ];

    public const TYPES = ['Incubation', 'Training', 'Workshop', 'Accelerator', 'Advisory'];

    public function coordinator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'coordinator_user_id');
    }

    public function applications(): HasMany
    {
        return $this->hasMany(ProgramApplication::class, 'program_id');
    }

    public function events(): HasMany
    {
        return $this->hasMany(Event::class, 'program_id');
    }
}
