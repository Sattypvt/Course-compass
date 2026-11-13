import { Course, UserPreferences, RecommendationResult } from '@/types';

const difficultyOrder: Record<string, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

export function generateRecommendations(
  courses: Course[],
  prefs: UserPreferences
): RecommendationResult[] {
  const results: RecommendationResult[] = [];

  for (const course of courses) {
    let score = 0;
    const reasons: string[] = [];
    const missingSkills: string[] = [];
    const prerequisites = course.skills.slice(0, 2);

    // Category / field of interest match (highest weight)
    if (course.category && prefs.field_of_interest.length > 0) {
      const categoryLower = course.category.toLowerCase();
      const hasMatch = prefs.field_of_interest.some((interest) => {
        const interestLower = interest.toLowerCase();
        return (
          categoryLower.includes(interestLower) ||
          interestLower.includes(categoryLower) ||
          categoryLower.includes(interestLower.split(' ')[0]) ||
          interestLower.split(' ')[0].includes(categoryLower.split(' ')[0])
        );
      });
      if (hasMatch) {
        score += 40;
        reasons.push(`Matches your interest in ${course.category}`);
      }
    }

    // Skills match
    if (course.skills && course.skills.length > 0 && prefs.existing_skills.length > 0) {
      const userSkillsLower = prefs.existing_skills.map((s) => s.toLowerCase());
      const matchedSkills = course.skills.filter((s) =>
        userSkillsLower.some((us) => s.toLowerCase().includes(us) || us.includes(s.toLowerCase()))
      );
      if (matchedSkills.length > 0) {
        score += matchedSkills.length * 10;
        reasons.push(`Builds on your existing skills: ${matchedSkills.slice(0, 3).join(', ')}`);
      }
      const missing = course.skills.filter(
        (s) => !userSkillsLower.some((us) => s.toLowerCase().includes(us) || us.includes(s.toLowerCase()))
      );
      missingSkills.push(...missing);
    } else if (course.skills) {
      missingSkills.push(...course.skills);
    }

    // Career goal match
    if (prefs.career_goal && course.skills) {
      const goalLower = prefs.career_goal.toLowerCase();
      const goalMatch = course.skills.some(
        (s) => goalLower.includes(s.toLowerCase()) || s.toLowerCase().includes(goalLower)
      );
      if (goalMatch) {
        score += 20;
        reasons.push(`Aligns with your career goal: ${prefs.career_goal}`);
      }
    }

    // Difficulty match based on education level
    if (course.difficulty && prefs.education_level) {
      const edu = prefs.education_level.toLowerCase();
      if (
        (course.difficulty === 'Beginner' && (edu.includes('high') || edu.includes('beginner') || edu.includes('some'))) ||
        (course.difficulty === 'Intermediate' && (edu.includes('bachelor') || edu.includes('college') || edu.includes('diploma'))) ||
        (course.difficulty === 'Advanced' && (edu.includes('master') || edu.includes('phd') || edu.includes('graduate')))
      ) {
        score += 15;
        reasons.push(`Appropriate difficulty for your education level`);
      }
    }

    // Budget match
    if (prefs.budget) {
      const budgetLower = prefs.budget.toLowerCase();
      if (budgetLower.includes('free') && course.is_free) {
        score += 15;
        reasons.push('Fits your free budget');
      } else if (budgetLower.includes('paid') || budgetLower.includes('premium') || budgetLower.includes('any')) {
        score += 5;
      } else if (budgetLower.includes('low') && (course.is_free || (course.price ?? 0) <= 50)) {
        score += 10;
        reasons.push('Fits your low budget');
      }
    }

    // Available time match
    if (course.duration_hours && prefs.available_time) {
      const timeLower = prefs.available_time.toLowerCase();
      if (timeLower.includes('limited') || timeLower.includes('few hours')) {
        if (course.duration_hours <= 30) {
          score += 10;
          reasons.push('Fits your limited schedule');
        }
      } else if (timeLower.includes('moderate')) {
        if (course.duration_hours <= 100) {
          score += 8;
        }
      } else if (timeLower.includes('full') || timeLower.includes('flexible') || timeLower.includes('a lot')) {
        score += 5;
      }
    }

    // Learning style (visual courses with lots of content, etc.)
    if (prefs.learning_style && course.students_count) {
      const styleLower = prefs.learning_style.toLowerCase();
      if (styleLower.includes('visual') || styleLower.includes('video')) {
        score += 3;
      }
      if (styleLower.includes('project') && course.skills && course.skills.length > 3) {
        score += 5;
        reasons.push('Project-oriented with hands-on skills');
      }
    }

    // Base score for having a good rating
    if (course.rating && course.rating >= 4.5) {
      score += 5;
    }

    if (score > 0) {
      results.push({
        course,
        reason: reasons.length > 0 ? reasons.join('. ') : 'General match based on your preferences',
        match_score: Math.min(score, 100),
        missing_skills: missingSkills.slice(0, 5),
        prerequisites,
        source: 'rule-based',
      });
    }
  }

  results.sort((a, b) => b.match_score - a.match_score);
  return results.slice(0, 8);
}
