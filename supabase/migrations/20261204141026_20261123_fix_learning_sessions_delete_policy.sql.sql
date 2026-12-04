/*
# Fix learning_sessions delete policy

1. Summary
- An earlier migration accidentally created the "delete_own_learning_sessions"
  DELETE policy on the learning_goals table instead of learning_sessions.
- Result: learning_goals had a duplicate DELETE policy, and learning_sessions
  had none, so users could not delete their own learning sessions.

2. Changes
- Drop the misplaced policy from learning_goals.
- Create the correct owner-scoped DELETE policy on learning_sessions.

3. Security
- learning_sessions DELETE is scoped TO authenticated and restricted to the
  row owner (auth.uid() = user_id). No other access changes.
*/

DROP POLICY IF EXISTS "delete_own_learning_sessions" ON learning_goals;

DROP POLICY IF EXISTS "delete_own_learning_sessions" ON learning_sessions;

CREATE POLICY "delete_own_learning_sessions" ON learning_sessions FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
