<?php

namespace App\Models;

use App\Traits\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BusinessHoliday extends Model
{
    use HasFactory, Auditable;

    protected $guarded = ['id'];
    public $timestamps = false;

    protected $casts = [
        'holiday_date' => 'date:Y-m-d',
    ];

    public function calendar(): BelongsTo
    {
        return $this->belongsTo(BusinessHoursCalendar::class, 'calendar_id');
    }
}
