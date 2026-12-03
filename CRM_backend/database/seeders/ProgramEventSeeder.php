<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\Contact;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\Program;
use App\Models\ProgramApplication;
use App\Models\User;
use Illuminate\Database\Seeder;

class ProgramEventSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::first();

        $incubation = Program::firstOrCreate(
            ['program_name' => 'IT Park Startup Incubation Cohort 2026'],
            [
                'program_type' => 'Incubation',
                'is_commercial' => true,
                'description' => 'Flagship 6-month incubation program with subsidized co-working desks, cloud credits, and investor mentorship.',
                'eligibility_criteria' => 'Registered Ethiopian tech startup (<3 years), MVP ready, minimum 2 technical founders.',
                'start_date' => '2026-01-15',
                'end_date' => '2026-07-15',
                'capacity' => 20,
                'is_active' => true,
                'coordinator_user_id' => $admin?->id,
            ]
        );

        $cloudBootcamp = Program::firstOrCreate(
            ['program_name' => 'Cloud Native & Kubernetes Engineering Bootcamp'],
            [
                'program_type' => 'Training',
                'is_commercial' => false,
                'description' => 'Intensive 4-week non-commercial technical upskilling cohort for park tenant engineering teams.',
                'eligibility_criteria' => 'Active Ethiopian IT Park tenants and partner engineering staff.',
                'start_date' => '2026-02-01',
                'end_date' => '2026-02-28',
                'capacity' => 40,
                'is_active' => true,
                'coordinator_user_id' => $admin?->id,
            ]
        );

        $exportClinic = Program::firstOrCreate(
            ['program_name' => 'BPO & Software Export Readiness Workshop'],
            [
                'program_type' => 'Workshop',
                'is_commercial' => false,
                'description' => 'Advisory workshop on international contracting, SOC2 compliance, and forex retention rules.',
                'eligibility_criteria' => 'Open to all commercial park tenants and scale-up ventures.',
                'start_date' => '2026-03-10',
                'end_date' => '2026-03-12',
                'capacity' => 60,
                'is_active' => true,
                'coordinator_user_id' => $admin?->id,
            ]
        );

        $afrotech = Account::where('organization_name', 'AfroTech Innovation Hub')->first();
        $yared = $afrotech ? Contact::where('account_id', $afrotech->id)->first() : null;

        if ($afrotech) {
            ProgramApplication::firstOrCreate(
                ['program_id' => $incubation->id, 'account_id' => $afrotech->id],
                [
                    'contact_id' => $yared?->id,
                    'application_date' => '2026-01-10',
                    'status' => ProgramApplication::STATUS_ACCEPTED,
                    'progress_notes' => 'Passed technical pitch review; assigned desk cluster B-04.',
                    'engagement_notes' => 'Attended 4/4 mentor office hours.',
                    'reviewed_by_user_id' => $admin?->id,
                    'reviewed_at' => now(),
                ]
            );
        }

        $demoDay = Event::firstOrCreate(
            ['event_name' => 'Cohort 2026 Investor Demo Day'],
            [
                'program_id' => $incubation->id,
                'event_type' => 'Demo Day',
                'description' => 'Live startup pitch showcase connecting IT Park incubatees with regional VC funds and angel syndicates.',
                'start_datetime' => '2026-06-25 14:00:00',
                'end_datetime' => '2026-06-25 18:00:00',
                'location' => 'Ethiopian IT Park Main Auditorium, Bole Lemi',
                'capacity' => 150,
                'is_public' => true,
                'status' => 'scheduled',
                'organizer_user_id' => $admin?->id,
            ]
        );

        $fintechSummit = Event::firstOrCreate(
            ['event_name' => 'East Africa FinTech & Cloud Infrastructure Summit'],
            [
                'program_id' => null,
                'event_type' => 'Summit',
                'description' => 'Annual ecosystem summit covering Tier-III data center hosting, payment interoperability, and AI.',
                'start_datetime' => '2026-04-18 09:00:00',
                'end_datetime' => '2026-04-18 17:00:00',
                'location' => 'ICT Park Commercial Plaza, Conference Hall A',
                'meeting_url' => 'https://meet.itpark.et/fintech-summit-2026',
                'capacity' => 200,
                'is_public' => true,
                'status' => 'scheduled',
                'organizer_user_id' => $admin?->id,
            ]
        );

        if ($afrotech) {
            EventRegistration::firstOrCreate(
                ['event_id' => $demoDay->id, 'account_id' => $afrotech->id],
                [
                    'contact_id' => $yared?->id,
                    'registration_status' => EventRegistration::STATUS_CONFIRMED,
                    'registered_at' => now(),
                    'notes' => 'Pitching SaaS platform in Slot #3.',
                ]
            );
        }
    }
}
