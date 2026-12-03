<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('activities', function (Blueprint $table) {
            $table->string('priority', 20)->default('medium')->after('status');
        });

        Schema::table('communications', function (Blueprint $table) {
            $table->string('direction', 20)->default('outbound')->after('communication_type');
            $table->string('outcome', 100)->nullable()->after('content');
        });
    }

    public function down(): void
    {
        Schema::table('communications', function (Blueprint $table) {
            $table->dropColumn(['direction', 'outcome']);
        });

        Schema::table('activities', function (Blueprint $table) {
            $table->dropColumn('priority');
        });
    }
};
