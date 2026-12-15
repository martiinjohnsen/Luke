import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFile, readdir } from "node:fs/promises";
const db = new PGlite({ extensions: { pgcrypto } });
try {
  // Reproduce Supabase's database roles and verified JWT identity for RLS tests.
  // This does not simulate GoTrue, SMTP delivery, or the realtime transport.
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz default now(),raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon,authenticated;
    grant execute on function auth.uid() to anon,authenticated;
    create schema extensions;
    create extension pgcrypto with schema extensions;
    create publication supabase_realtime;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated;
    grant select,insert,delete on storage.objects to authenticated;
  `);
  for (const name of (
    await readdir(new URL("../supabase/migrations/", import.meta.url))
  ).sort()) {
    if (name.endsWith(".sql")) {
      const migration=await readFile(new URL("../supabase/migrations/"+name,import.meta.url),"utf8");
      // Exercise the existing app before the paid-sharing upgrade changes its
      // invitation permissions, then test that upgrade and its paid entry point.
      if (name.startsWith("20261109") || name.startsWith("20261122") || name.startsWith("20261126") || name.startsWith("20261127") || name.startsWith("20261128") || name.startsWith("20261129") || name.startsWith("20261130") || name.startsWith("20261201") || name.startsWith("20261202") || name.startsWith("20261203") || name.startsWith("20261204") || name.startsWith("20261205") || name.startsWith("20261206") || name.startsWith("20261207") || name.startsWith("20261208") || name.startsWith("20261209") || name.startsWith("20261210") || name.startsWith("20261211") || name.startsWith("20261212") || name.startsWith("20261213") || name.startsWith("20261215")) continue;
      await db.exec(migration);
      if((name.startsWith("20261107") || name.startsWith("20261108"))) await db.exec(migration);
    }
  }
  for (const name of (await readdir(new URL("../supabase/tests/", import.meta.url))).sort()) {
    if (!name.endsWith(".sql")) continue;
    if (name === "owner_push.sql" || name === "tower_stack.sql" || name === "billing.sql" || name === "share_codes.sql" || name === "collaborators.sql" || name === "quiz_and_codes.sql" || name === "quiz_points_scratch.sql" || name === "fixed_quiz_penalty.sql" || name === "configurable_quiz_points.sql" || name === "avatar_streaks.sql" || name === "gingerbread_avatar.sql" || name === "avatar_accessories.sql" || name === "avatar_separate_colors.sql" || name === "avatar_women.sql" || name === "avatar_new_figures.sql" || name === "avatar_kids.sql" || name === "avatar_colors.sql" || name === "quiz_order.sql" || name === "quiz_order_scoring.sql" || name === "competition_overview.sql" || name === "flexible_invitations.sql" || name === "remove_share_order.sql" || name === "timed_quiz.sql" || name === "map_sentence.sql" || name === "shuffle_comment_audio.sql" || name === "entry_competitions.sql" || name === "number_percent.sql" || name === "relative_scoring.sql" || name === "entry_notes.sql" || name === "podium_reactions.sql" || name === "collect_reaction.sql" || name === "teams_steal.sql" || name === "either.sql" || name === "early_results.sql" || name === "any_correct.sql" || name === "missed_comments.sql" || name === "new_games.sql" || name === "gamble.sql" || name === "collect_twenty.sql" || name === "reaction_stricter.sql" || name === "teams_late.sql" || name === "load_safety.sql" || name === "rps.sql" || name === "stable_teams.sql" || name === "gamble_retry.sql" || name === "person_link.sql" || name === "unified_share.sql" || name === "stable_pairs.sql" || name === "steal_guess.sql" || name === "rekey_answers.sql" || name === "owner_live.sql" || name === "day_choices.sql" || name === "closed_choices.sql" || name === "team_partial.sql" || name === "theme_settings.sql" || name === "owner_live_partner.sql" || name === "challenge_points.sql" || name === "comment_video.sql" || name === "six_teams.sql" || name === "hide_challenge_scores.sql" || name === "prizes.sql" || name === "push.sql" || name === "more_games.sql" || name === "five_more_games.sql" || name === "notifications.sql" || name === "duels.sql" || name.startsWith("free_sharing_")) continue;
    const result = await db.exec(await readFile(new URL("../supabase/tests/" + name, import.meta.url), "utf8"));
    console.log(result.at(-1).rows[0].result);
  }
  const freeSharing = await readFile(new URL("../supabase/migrations/202611090002_restore_free_sharing.sql", import.meta.url), "utf8");
  // The restoration also works on installations that never enabled payments.
  await db.exec(freeSharing);
  await db.exec(freeSharing);
  const billing = await readFile(new URL("../supabase/migrations/202611090001_paid_sharing.sql", import.meta.url), "utf8");
  await db.exec(billing);
  await db.exec(billing);
  const result = await db.exec(await readFile(new URL("../supabase/tests/billing.sql", import.meta.url), "utf8"));
  console.log(result.at(-1).rows[0].result);
  const codes = await readFile(new URL("../supabase/migrations/202611220001_share_codes.sql", import.meta.url), "utf8");
  await db.exec(codes);
  await db.exec(codes);
  const codeResult = await db.exec(await readFile(new URL("../supabase/tests/share_codes.sql", import.meta.url), "utf8"));
  console.log(codeResult.at(-1).rows[0].result);
  await db.exec(await readFile(new URL("../supabase/tests/free_sharing_setup.sql", import.meta.url), "utf8"));
  await db.exec(freeSharing);
  await db.exec(freeSharing);
  const restored = await db.exec(await readFile(new URL("../supabase/tests/free_sharing_restore.sql", import.meta.url), "utf8"));
  console.log(restored.at(-1).rows[0].result);
  const collaborators = await readFile(new URL("../supabase/migrations/202611260001_collaborators.sql", import.meta.url), "utf8");
  await db.exec(collaborators);
  const collaboratorParticipants = await readFile(new URL("../supabase/migrations/202611260002_collaborator_participants.sql", import.meta.url), "utf8");
  await db.exec(collaboratorParticipants);
  const collaborationResult = await db.exec(await readFile(new URL("../supabase/tests/collaborators.sql", import.meta.url), "utf8"));
  console.log(collaborationResult.at(-1).rows[0].result);
  const quizAndCodes = await readFile(new URL("../supabase/migrations/202611260003_quiz_and_codes.sql", import.meta.url), "utf8");
  await db.exec(quizAndCodes);
  await db.exec(quizAndCodes);
  const latestResult = await db.exec(await readFile(new URL("../supabase/tests/quiz_and_codes.sql", import.meta.url), "utf8"));
  console.log(latestResult.at(-1).rows[0].result);
  const quizPointsScratch = await readFile(new URL("../supabase/migrations/202611270001_quiz_points_scratch.sql", import.meta.url), "utf8");
  await db.exec(quizPointsScratch);
  await db.exec(quizPointsScratch);
  const pointsResult = await db.exec(await readFile(new URL("../supabase/tests/quiz_points_scratch.sql", import.meta.url), "utf8"));
  console.log(pointsResult.at(-1).rows[0].result);
  const fixedPenalty = await readFile(new URL("../supabase/migrations/202611270002_fixed_quiz_penalty.sql", import.meta.url), "utf8");
  await db.exec(fixedPenalty);
  await db.exec(fixedPenalty);
  const fixedPenaltyResult = await db.exec(await readFile(new URL("../supabase/tests/fixed_quiz_penalty.sql", import.meta.url), "utf8"));
  console.log(fixedPenaltyResult.at(-1).rows[0].result);
  const configurablePoints = await readFile(new URL("../supabase/migrations/202611270003_configurable_quiz_points.sql", import.meta.url), "utf8");
  await db.exec(configurablePoints);
  await db.exec(configurablePoints);
  const configurableResult = await db.exec(await readFile(new URL("../supabase/tests/configurable_quiz_points.sql", import.meta.url), "utf8"));
  console.log(configurableResult.at(-1).rows[0].result);
  const avatarStreaks = await readFile(new URL("../supabase/migrations/202611270004_avatar_streaks.sql", import.meta.url), "utf8");
  await db.exec(avatarStreaks);
  const avatarResult = await db.exec(await readFile(new URL("../supabase/tests/avatar_streaks.sql", import.meta.url), "utf8"));
  console.log(avatarResult.at(-1).rows[0].result);
  const gingerbreadAvatar = await readFile(new URL("../supabase/migrations/202611270005_gingerbread_avatar.sql", import.meta.url), "utf8");
  await db.exec(gingerbreadAvatar);
  const gingerbreadResult = await db.exec(await readFile(new URL("../supabase/tests/gingerbread_avatar.sql", import.meta.url), "utf8"));
  console.log(gingerbreadResult.at(-1).rows[0].result);
  const avatarAccessories = await readFile(new URL("../supabase/migrations/202611270006_avatar_accessories.sql", import.meta.url), "utf8");
  await db.exec(avatarAccessories);
  const accessoriesResult = await db.exec(await readFile(new URL("../supabase/tests/avatar_accessories.sql", import.meta.url), "utf8"));
  console.log(accessoriesResult.at(-1).rows[0].result);
  const separateColors = await readFile(new URL("../supabase/migrations/202611270007_avatar_separate_colors.sql", import.meta.url), "utf8");
  await db.exec(separateColors);
  const separateColorsResult = await db.exec(await readFile(new URL("../supabase/tests/avatar_separate_colors.sql", import.meta.url), "utf8"));
  console.log(separateColorsResult.at(-1).rows[0].result);
  const avatarWomen = await readFile(new URL("../supabase/migrations/202611270008_avatar_women.sql", import.meta.url), "utf8");
  await db.exec(avatarWomen);
  const avatarWomenResult = await db.exec(await readFile(new URL("../supabase/tests/avatar_women.sql", import.meta.url), "utf8"));
  console.log(avatarWomenResult.at(-1).rows[0].result);
  const newFigures = await readFile(new URL("../supabase/migrations/202611280001_avatar_new_figures.sql", import.meta.url), "utf8");
  await db.exec(newFigures);
  await db.exec(newFigures);
  const newFiguresResult = await db.exec(await readFile(new URL("../supabase/tests/avatar_new_figures.sql", import.meta.url), "utf8"));
  console.log(newFiguresResult.at(-1).rows[0].result);
  const kids = await readFile(new URL("../supabase/migrations/202611280002_avatar_kids.sql", import.meta.url), "utf8");
  await db.exec(kids);
  await db.exec(kids);
  const kidsResult = await db.exec(await readFile(new URL("../supabase/tests/avatar_kids.sql", import.meta.url), "utf8"));
  console.log(kidsResult.at(-1).rows[0].result);
  const avatarColors = await readFile(new URL("../supabase/migrations/202611280003_avatar_colors.sql", import.meta.url), "utf8");
  await db.exec(avatarColors);
  await db.exec(avatarColors);
  const avatarColorsResult = await db.exec(await readFile(new URL("../supabase/tests/avatar_colors.sql", import.meta.url), "utf8"));
  console.log(avatarColorsResult.at(-1).rows[0].result);
  const quizOrder = await readFile(new URL("../supabase/migrations/202611280004_quiz_order.sql", import.meta.url), "utf8");
  await db.exec(quizOrder);
  await db.exec(quizOrder);
  const orderScoring = await readFile(new URL("../supabase/migrations/202611280005_quiz_order_scoring.sql", import.meta.url), "utf8");
  await db.exec(orderScoring);
  await db.exec(orderScoring);
  const competition = await readFile(new URL("../supabase/migrations/202611280006_competition_overview.sql", import.meta.url), "utf8");
  await db.exec(competition);
  await db.exec(competition);
  const quizOrderResult = await db.exec(await readFile(new URL("../supabase/tests/quiz_order.sql", import.meta.url), "utf8"));
  console.log(quizOrderResult.at(-1).rows[0].result);
  const competitionResult = await db.exec(await readFile(new URL("../supabase/tests/competition_overview.sql", import.meta.url), "utf8"));
  console.log(competitionResult.at(-1).rows[0].result);
  const flexible = await readFile(new URL("../supabase/migrations/202611280007_flexible_invitations.sql", import.meta.url), "utf8");
  await db.exec(flexible);
  await db.exec(flexible);
  const flexibleResult = await db.exec(await readFile(new URL("../supabase/tests/flexible_invitations.sql", import.meta.url), "utf8"));
  console.log(flexibleResult.at(-1).rows[0].result);
  const removeOrder = await readFile(new URL("../supabase/migrations/202611280009_remove_share_order.sql", import.meta.url), "utf8");
  await db.exec(removeOrder);
  await db.exec(removeOrder);
  const removeResult = await db.exec(await readFile(new URL("../supabase/tests/remove_share_order.sql", import.meta.url), "utf8"));
  console.log(removeResult.at(-1).rows[0].result);
  const timed = await readFile(new URL("../supabase/migrations/202611280010_timed_quiz.sql", import.meta.url), "utf8");
  await db.exec(timed);
  await db.exec(timed);
  const timedResult = await db.exec(await readFile(new URL("../supabase/tests/timed_quiz.sql", import.meta.url), "utf8"));
  console.log(timedResult.at(-1).rows[0].result);
  const orderAgain = await db.exec(await readFile(new URL("../supabase/tests/quiz_order.sql", import.meta.url), "utf8"));
  console.log("after timed quiz: " + orderAgain.at(-1).rows[0].result);
  const mapSentence = await readFile(new URL("../supabase/migrations/202611280011_map_sentence.sql", import.meta.url), "utf8");
  await db.exec(mapSentence);
  await db.exec(mapSentence);
  const mapSentenceResult = await db.exec(await readFile(new URL("../supabase/tests/map_sentence.sql", import.meta.url), "utf8"));
  console.log(mapSentenceResult.at(-1).rows[0].result);
  const timedAgain = await db.exec(await readFile(new URL("../supabase/tests/timed_quiz.sql", import.meta.url), "utf8"));
  console.log("after map/sentence: " + timedAgain.at(-1).rows[0].result);
  const orderThird = await db.exec(await readFile(new URL("../supabase/tests/quiz_order.sql", import.meta.url), "utf8"));
  console.log("after map/sentence: " + orderThird.at(-1).rows[0].result);
  const shuffle = await readFile(new URL("../supabase/migrations/202611290001_shuffle_comment_audio.sql", import.meta.url), "utf8");
  await db.exec(shuffle);
  await db.exec(shuffle);
  const shuffleResult = await db.exec(await readFile(new URL("../supabase/tests/shuffle_comment_audio.sql", import.meta.url), "utf8"));
  console.log(shuffleResult.at(-1).rows[0].result);
  for (const name of ["map_sentence.sql", "timed_quiz.sql", "quiz_order.sql"]) {
    const again = await db.exec(await readFile(new URL(`../supabase/tests/${name}`, import.meta.url), "utf8"));
    console.log("after shuffle/audio: " + again.at(-1).rows[0].result);
  }
  const entries = await readFile(new URL("../supabase/migrations/202611290002_entry_competitions.sql", import.meta.url), "utf8");
  await db.exec(entries);
  await db.exec(entries);
  await db.exec(await readFile(new URL("../supabase/migrations/202611290003_number_percent.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290004_game_resume.sql", import.meta.url), "utf8"));
  const entriesResult = await db.exec(await readFile(new URL("../supabase/tests/entry_competitions.sql", import.meta.url), "utf8"));
  console.log(entriesResult.at(-1).rows[0].result);
  for (const name of ["competition_overview.sql", "map_sentence.sql", "media_greetings.sql"]) {
    const again = await db.exec(await readFile(new URL(`../supabase/tests/${name}`, import.meta.url), "utf8"));
    console.log("after entries: " + again.at(-1).rows[0].result);
  }
  const percent = await readFile(new URL("../supabase/migrations/202611290003_number_percent.sql", import.meta.url), "utf8");
  await db.exec(percent);
  await db.exec(percent);
  await db.exec(await readFile(new URL("../supabase/migrations/202611290004_game_resume.sql", import.meta.url), "utf8"));
  for (const name of ["number_percent.sql", "entry_competitions.sql"]) {
    const again = await db.exec(await readFile(new URL(`../supabase/tests/${name}`, import.meta.url), "utf8"));
    console.log(again.at(-1).rows[0].result);
  }
  const scoring = await readFile(new URL("../supabase/migrations/202611290005_relative_scoring.sql", import.meta.url), "utf8");
  await db.exec(scoring);
  await db.exec(scoring);
  await db.exec(await readFile(new URL("../supabase/migrations/202611290006_gentler_scoring.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290007_adaptive_limit.sql", import.meta.url), "utf8"));
  const scoringResult = await db.exec(await readFile(new URL("../supabase/tests/relative_scoring.sql", import.meta.url), "utf8"));
  console.log(scoringResult.at(-1).rows[0].result);
  for (const name of ["number_percent.sql", "map_sentence.sql", "timed_quiz.sql", "shuffle_comment_audio.sql"]) {
    const again = await db.exec(await readFile(new URL(`../supabase/tests/${name}`, import.meta.url), "utf8"));
    console.log("after scoring: " + again.at(-1).rows[0].result);
  }
  await db.exec(await readFile(new URL("../supabase/migrations/202611290008_entry_notes.sql", import.meta.url), "utf8"));
  for (const name of ["entry_notes.sql", "media_greetings.sql", "relative_scoring.sql"]) {
    const again = await db.exec(await readFile(new URL(`../supabase/tests/${name}`, import.meta.url), "utf8"));
    console.log("after notes: " + again.at(-1).rows[0].result);
  }
  await db.exec(await readFile(new URL("../supabase/migrations/202611290009_podium_reactions.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290010_reaction_one_word.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290011_reaction_ten_letters.sql", import.meta.url), "utf8"));
  const reactions = await db.exec(await readFile(new URL("../supabase/tests/podium_reactions.sql", import.meta.url), "utf8"));
  console.log(reactions.at(-1).rows[0].result);
  await db.exec(await readFile(new URL("../supabase/migrations/202611290012_collect_reaction.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290013_reaction_sooner.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290014_reaction_image.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290015_reaction_gentler.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290016_teams_steal.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290017_either.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290018_early_results.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611290019_settled_numbers.sql", import.meta.url), "utf8"));
  for (const name of ["early_results.sql", "either.sql", "teams_steal.sql", "collect_reaction.sql", "relative_scoring.sql", "entry_competitions.sql", "number_percent.sql", "entry_notes.sql"]) {
    const again = await db.exec(await readFile(new URL(`../supabase/tests/${name}`, import.meta.url), "utf8"));
    console.log("after collect/reaction: " + again.at(-1).rows[0].result);
  }
  await db.exec(await readFile(new URL("../supabase/migrations/202611290020_any_correct.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300001_missed_comments.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300002_new_games.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300003_whack_per_elf.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300004_games_tuning.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300005_more_santas.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300006_even_more_santas.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300007_gamble.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300008_gamble_ladder.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300009_luck_round_two.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300010_shell_harder_start.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300011_luck_odds.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300012_luck_odds_last.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300013_gamble_curve.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300014_collect_twenty.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300015_quiz_reading_time.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300016_reaction_stricter.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300017_reaction_middle.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300018_teams_late.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300019_teams_late_two.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300020_shell_more_swaps.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300021_perf_participants.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300022_sentence_check.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300023_fair_seconds.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300024_fair_seconds_margin.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300025_save_no_lock_wait.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300026_save_rate.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300027_save_try_lock.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300028_realtime_off.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300029_fair_seconds_retry.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300030_teams_played.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300031_reaction_resend.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300032_timed_quiz_resume.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202611300033_pace_success_only.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612010001_load_safety.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612010002_rps.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612010003_stable_teams.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612010004_gamble_retry.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612010005_quiz_count_sentence.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612020001_luck_first_round.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612020002_person_link.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612020003_unified_share.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612020004_stable_pairs.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612020005_lone_partner.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612030001_quiz_floor.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612030002_quiz_linear.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612030003_pair_override.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612030004_steal_guess.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612030005_rekey_answers.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612030006_owner_live.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612030007_day_choices.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612040001_closed_choices.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612040002_team_partial.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612040003_theme_settings.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612040004_owner_live_partner.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612040005_luck_second_round.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050001_challenge_points.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050002_choice_times.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050003_comment_video.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050004_six_teams.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050005_hide_challenge_scores.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050006_prizes.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050007_challenge_after_day.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050008_rekey_any_edit.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050009_prize_total.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050010_push.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050011_new_games.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050012_ring_tuning.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050013_rhythm_bid.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050014_rhythm_end.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050015_rhythm_faster.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050016_relative_floor.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050017_floor_outliers.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050018_ring_faster.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050019_ring_distance.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050020_middle.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050021_ring_top_speed.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050022_rhythm_top_speed.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612050023_ring_rhythm_tuning.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612060001_ring_closer.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612060002_ring_top_speed.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612060003_owner_push.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612060004_tower_stack.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612060005_punch_cap.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612060007_quarter_floor.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612060008_reaction_count.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612060009_best_combo.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612070001_rhythm_end_faster.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612080001_owner_group_view.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612080002_shell_ball_stays.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612080003_quiz_lead_grace.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612080004_bid_winner_pays.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612090001_more_games.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612100001_dice_first_round.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612100002_higher_equal_sleigh_size.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612100003_notifications.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612110001_duels.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612110002_snowball_count.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612110003_snowball_count_back.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612120001_owner_live_duels.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612130001_score_cache_load.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612130002_store_minus.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/202612150001_owner_pairs.sql", import.meta.url), "utf8"));
  // Mellomlagringen av poeng er av i de eldre testene (de endrer data og leser poengene rett etterpå).
  await db.exec("set luke.score_cache_seconds = '0'");
  for (const name of ["duels.sql", "notifications.sql", "five_more_games.sql", "more_games.sql", "push.sql", "owner_push.sql", "tower_stack.sql", "prizes.sql", "hide_challenge_scores.sql", "six_teams.sql", "comment_video.sql", "challenge_points.sql", "owner_live_partner.sql", "theme_settings.sql", "team_partial.sql", "closed_choices.sql", "day_choices.sql", "owner_live.sql", "rekey_answers.sql", "steal_guess.sql", "stable_pairs.sql", "unified_share.sql", "person_link.sql", "gamble_retry.sql", "gamble.sql", "load_safety.sql", "rps.sql", "stable_teams.sql", "any_correct.sql", "missed_comments.sql", "timed_quiz.sql", "new_games.sql", "collect_twenty.sql", "teams_late.sql", "relative_scoring.sql", "entry_competitions.sql", "reaction_stricter.sql"]) {
    const again = await db.exec(await readFile(new URL(`../supabase/tests/${name}`, import.meta.url), "utf8"));
    console.log("latest: " + again.at(-1).rows[0].result);
  }
} catch (error) {
  console.error(error.message);
  if (error.detail) console.error(error.detail);
  if (error.hint) console.error(error.hint);
  if (error.where) console.error(error.where);
  process.exitCode = 1;
} finally {
  await db.close();
}
