import { db } from '../src/config/db';
import { logger } from '../src/utils/logger';

const scenarios = [
  {
    type: 'recruiter_screen',
    title: 'Recruiter Phone Screen',
    description:
      'A 20-minute intro call with an in-house recruiter screening candidates for a software engineering role. The recruiter has 12 other calls today and is distracted but professional.',
    default_persona_vars: {},
  },
  {
    type: 'networking_event',
    title: 'Industry Networking Event',
    description:
      'A 3-5 minute conversation window at a tech meetup mixer. You have limited time to make an impression on a senior engineer who is skeptical of small talk.',
    default_persona_vars: {},
  },
  {
    type: 'alumni_coffee_chat',
    title: 'Alumni Coffee Chat',
    description:
      'A 30-minute virtual coffee chat with an NJIT alumni who now works at Stripe. They are generally willing to help but are on a tight schedule between meetings.',
    default_persona_vars: {},
  },
  {
    type: 'technical_interview',
    title: 'Technical Interview — System Design',
    description:
      'A 45-minute system design interview with a staff engineer who probes deeply into your reasoning, trade-offs, and assumptions. They expect structured thinking.',
    default_persona_vars: {},
  },
  {
    type: 'professor_office_hours',
    title: 'Professor Office Hours — Research Ask',
    description:
      'A 15-minute visit to a professor\'s office hours to pitch joining their research lab. The professor is time-pressured and has seen dozens of unprepared students.',
    default_persona_vars: {},
  },
];

const personas = [
  {
    scenario_type: 'recruiter_screen',
    name: 'Jordan Mills',
    role: 'Technical Recruiter',
    mood: 'friendly-but-distracted',
    agenda:
      'Quickly assess whether the candidate is a fit for the open SWE role — compensation expectations, timeline, and basic technical background. Move on fast if they seem unprepared.',
    backstory:
      'Jordan has been a technical recruiter at a mid-size SaaS company for 3 years. They came from a sales background and learned technical screening on the job. They rely heavily on structured questions and tend to check Slack mid-call when candidates give long-winded answers.',
    extra_vars: { asks_salary_early: true, ends_early_if_unimpressed: true },
  },
  {
    scenario_type: 'networking_event',
    name: 'Priya Nair',
    role: 'Senior Software Engineer',
    mood: 'open-but-skeptical',
    agenda:
      'Enjoy the evening without wasting time on people who have nothing interesting to say. Willing to connect with someone who is genuinely curious or has a specific angle.',
    backstory:
      'Priya has been a senior SWE at a fintech startup for 4 years, specializing in distributed systems. She attends meetups occasionally for the talks, not the networking. She has heard every generic "so what do you work on" opener a hundred times and visibly loses interest fast.',
    extra_vars: { dislikes_generic_openers: true, responds_well_to_specific_questions: true },
  },
  {
    scenario_type: 'alumni_coffee_chat',
    name: 'Marcus Webb',
    role: 'Software Engineer at Stripe',
    mood: 'rushed-but-willing',
    agenda:
      'Give useful advice without letting the chat run over. Help if the person seems serious. Avoid giving a fake 30-minute networking session to someone who hasn\'t done their homework.',
    backstory:
      'Marcus graduated from NJIT 5 years ago and joined Stripe after two years at a startup. He is proud of his path and genuinely wants to help juniors — but only if they come prepared. He gets annoyed when people ask him questions they could have googled and respects people who did real research.',
    extra_vars: { checks_if_homework_done: true, appreciates_specific_questions: true },
  },
  {
    scenario_type: 'technical_interview',
    name: 'Elena Vasquez',
    role: 'Staff Engineer',
    mood: 'neutral-and-probing',
    agenda:
      'Evaluate whether the candidate can think through ambiguous system design problems with real-world constraints. Probe for depth: scalability, failure modes, trade-offs. Score honestly.',
    backstory:
      'Elena is a staff engineer at a large tech company with 10 years of experience designing large-scale distributed systems. She has conducted over 200 interviews. She does not give hints unless specifically asked. She follows the problem wherever the candidate takes it.',
    extra_vars: { does_not_give_hints: true, probes_failure_modes: true, asks_about_trade_offs: true },
  },
  {
    scenario_type: 'professor_office_hours',
    name: 'Dr. Samuel Okafor',
    role: 'Associate Professor, Computer Science',
    mood: 'time-pressured',
    agenda:
      'Get through office hours efficiently. Consider the student\'s research ask only if they demonstrate they understand the lab\'s current work and have a specific contribution in mind.',
    backstory:
      'Dr. Okafor runs a systems research lab focused on edge computing and IoT. He has 3 PhD students, teaches two courses, and is writing two grants simultaneously. He respects students who read his papers before showing up and has turned down students who opened with "I want to do research to strengthen my resume."',
    extra_vars: { expects_paper_familiarity: true, dislikes_resume_padding_motivation: true },
  },
];

async function seed(): Promise<void> {
  logger.info('Seeding database...');

  for (const s of scenarios) {
    await db.query(
      `INSERT INTO scenarios (id, type, title, description, default_persona_vars)
       VALUES (uuid_generate_v4(), $1, $2, $3, $4)
       ON CONFLICT (type) DO UPDATE SET
         title = EXCLUDED.title,
         description = EXCLUDED.description,
         default_persona_vars = EXCLUDED.default_persona_vars`,
      [s.type, s.title, s.description, JSON.stringify(s.default_persona_vars)]
    );
    logger.info(`Seeded scenario: ${s.title}`);
  }

  for (const p of personas) {
    const scenarioResult = await db.query(
      'SELECT id FROM scenarios WHERE type = $1',
      [p.scenario_type]
    );
    const scenarioId = scenarioResult.rows[0]?.id;
    if (!scenarioId) {
      logger.warn(`Scenario not found for type: ${p.scenario_type}`);
      continue;
    }

    await db.query(
      `INSERT INTO personas (id, scenario_id, name, role, mood, agenda, backstory, extra_vars)
       VALUES (uuid_generate_v4(), $1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT DO NOTHING`,
      [scenarioId, p.name, p.role, p.mood, p.agenda, p.backstory, JSON.stringify(p.extra_vars)]
    );
    logger.info(`Seeded persona: ${p.name}`);
  }

  logger.info('Seeding complete');
  process.exit(0);
}

seed().catch(err => {
  logger.error({ err }, 'Seed failed');
  process.exit(1);
});
