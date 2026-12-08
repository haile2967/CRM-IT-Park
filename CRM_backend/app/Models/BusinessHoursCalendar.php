<?php

namespace App\Models;

use App\Traits\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BusinessHoursCalendar extends Model
{
    use HasFactory, Auditable;

    protected $guarded = ['id'];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function hours(): HasMany
    {
        return $this->hasMany(BusinessHour::class, 'calendar_id')->orderBy('day_of_week');
    }

    public function holidays(): HasMany
    {
        return $this->hasMany(BusinessHoliday::class, 'calendar_id')->orderBy('holiday_date');
    }
}
