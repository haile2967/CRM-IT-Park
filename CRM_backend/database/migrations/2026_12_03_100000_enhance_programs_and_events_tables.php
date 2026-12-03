<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('programs', function (Blueprint $table) {
            $table->boolean('is_commercial')->default(false)->after('program_type');
            $table->integer('capacity')->nullable()->after('end_date');
            $table->foreignId('coordinator_user_id')->nullable()->after('is_active')->constrained('users')->nullOnDelete();
            $table->text('eligibility_criteria')->nullable()->after('description');
        });

        Schema::table('program_applications', function (Blueprint $table) {
            $table->text('review_notes')->nullable()->after('engagement_notes');
            $table->foreignId('reviewed_by_user_id')->nullable()->after('review_notes')->constrained('users')->nullOnDelete();
            $table->dateTime('reviewed_at')->nullable()->after('reviewed_by_user_id');
        });

        Schema::table('events', function (Blueprint $table) {
            $table->string('event_type', 50)->default('Workshop')->after('event_name');
            $table->string('meeting_url', 500)->nullable()->after('location');
            $table->boolean('is_public')->default(false)->after('capacity');
            $table->foreignId('organizer_user_id')->nullable()->after('status')->constrained('users')->nullOnDelete();
        });

        Schema::table('event_registrations', function (Blueprint $table) {
            $table->text('notes')->nullable()->after('attended_at');
        });
    }

    public function down(): void
    {
        Schema::table('event_registrations', function (Blueprint $table) {
            $table->dropColumn('notes');
        });

        Schema::table('events', function (Blueprint $table) {
            $table->dropForeign(['organizer_user_id']);
            $table->dropColumn(['event_type', 'meeting_url', 'is_public', 'organizer_user_id']);
        });

        Schema::table('program_applications', function (Blueprint $table) {
            $table->dropForeign(['reviewed_by_user_id']);
            $table->dropColumn(['review_notes', 'reviewed_by_user_id', 'reviewed_at']);
        });

        Schema::table('programs', function (Blueprint $table) {
            $table->dropForeign(['coordinator_user_id']);
            $table->dropColumn(['is_commercial', 'capacity', 'coordinator_user_id', 'eligibility_criteria']);
        });
    }
};
