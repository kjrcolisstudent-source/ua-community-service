/**
 * Skills-Based Volunteer Activity Matching Algorithm
 * 
 * Computes semantic & exact overlap between a student's declared skills & interests
 * and an activity's category and required competencies.
 */

export function calculateActivityMatch(student, activity) {
  const studentSkills = Array.isArray(student.skills) 
    ? student.skills 
    : (typeof student.skills === 'string' ? JSON.parse(student.skills || '[]') : []);

  const studentInterests = Array.isArray(student.interests) 
    ? student.interests 
    : (typeof student.interests === 'string' ? JSON.parse(student.interests || '[]') : []);

  const requiredSkills = Array.isArray(activity.required_skills)
    ? activity.required_skills
    : (typeof activity.required_skills === 'string' ? JSON.parse(activity.required_skills || '[]') : []);

  const normalize = (str) => String(str || '').trim().toLowerCase();

  const normStudentSkills = studentSkills.map(normalize);
  const normStudentInterests = studentInterests.map(normalize);

  // 1. Calculate Skill Matches
  const matchedSkills = [];
  requiredSkills.forEach(reqSkill => {
    const normReq = normalize(reqSkill);
    // Exact or substring match (e.g. "First Aid" matches "Basic First Aid" or "First Aid Responder")
    const found = studentSkills.find(sSkill => {
      const normStudent = normalize(sSkill);
      return normStudent === normReq || normStudent.includes(normReq) || normReq.includes(normStudent);
    });
    if (found) {
      matchedSkills.push(reqSkill);
    }
  });

  // 2. Calculate Interest Matches
  const matchedInterests = [];
  const activityCat = normalize(activity.category_name || activity.category || '');
  const activityTitle = normalize(activity.name || '');

  studentInterests.forEach(interest => {
    const normInt = normalize(interest);
    if (
      activityCat.includes(normInt) || 
      normInt.includes(activityCat) ||
      activityTitle.includes(normInt)
    ) {
      matchedInterests.push(interest);
    }
  });

  // 3. Weighting formula:
  // - Skills Match weight: 60%
  // - Interest / Category Alignment weight: 40%
  let skillScore = 0;
  if (requiredSkills.length > 0) {
    skillScore = matchedSkills.length / requiredSkills.length;
  } else if (normStudentSkills.length > 0) {
    skillScore = 0.5; // neutral baseline if activity has no specific skill barrier
  }

  let interestScore = 0;
  if (matchedInterests.length > 0) {
    interestScore = 1.0;
  } else if (normStudentInterests.length === 0) {
    interestScore = 0.3; // neutral baseline if student declared no specific interests
  }

  // Calculate composite percentage
  const compositeRatio = (skillScore * 0.60) + (interestScore * 0.40);
  const matchPercentage = Math.min(100, Math.round(compositeRatio * 100));

  // 4. Generate Clear Explanation Rationale
  const matchReasons = [];

  if (matchedSkills.length > 0) {
    matchReasons.push(`Matches ${matchedSkills.length} required skill${matchedSkills.length > 1 ? 's' : ''}: ${matchedSkills.join(', ')}`);
  }

  if (matchedInterests.length > 0) {
    matchReasons.push(`Aligns with your interest in "${matchedInterests.join(', ')}"`);
  }

  if (matchReasons.length === 0) {
    if (requiredSkills.length === 0) {
      matchReasons.push('Open to all volunteers (no specialized skills required)');
    } else {
      matchReasons.push('General university community service opportunity');
    }
  }

  return {
    matchPercentage,
    matchedSkills,
    matchedInterests,
    missingSkills: requiredSkills.filter(r => !matchedSkills.includes(r)),
    matchReasons,
    isRecommended: matchPercentage >= 40
  };
}

/**
 * Ranks a list of activities specifically for a given volunteer
 */
export function rankActivitiesForStudent(activities, student) {
  if (!student) {
    return activities.map(act => ({
      ...act,
      matchPercentage: 0,
      matchedSkills: [],
      matchedInterests: [],
      matchReasons: ['Log in to see personalized recommendations'],
      isRecommended: false
    }));
  }

  return activities
    .map(act => {
      const matchDetails = calculateActivityMatch(student, act);
      return {
        ...act,
        ...matchDetails
      };
    })
    .sort((a, b) => {
      // Sort by match percentage descending, then by earliest activity date
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
}
