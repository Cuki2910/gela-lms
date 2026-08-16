export interface GradeEntry {
  score: number;
  maxScore: number;
  weight: number; // e.g. 40.0 for 40% weight
}

export interface CalculatedResult {
  finalPercentage: number;
  letterGrade: string;
  stars: number;
  performanceMessage: string;
  themeColor: string;
}

export function calculateCourseGrade(entries: GradeEntry[]): CalculatedResult {
  if (entries.length === 0) {
    return {
      finalPercentage: 0,
      letterGrade: "N/A",
      stars: 0,
      performanceMessage: "Bé chưa có điểm số nào học kì này.",
      themeColor: "text-gray-400",
    };
  }

  // Group by category weighting if applicable, or simple weighted average
  let totalWeightedScore = 0;
  let totalWeight = 0;

  for (const entry of entries) {
    if (entry.maxScore <= 0) continue;
    
    const percentage = (entry.score / entry.maxScore) * 100;
    totalWeightedScore += percentage * entry.weight;
    totalWeight += entry.weight;
  }

  const finalPercentage = totalWeight > 0 ? totalWeightedScore / totalWeight : 0;

  let letterGrade = "F";
  let stars = 1;
  let performanceMessage = "Cố lên con nhé! Hãy chăm chỉ ôn bài và làm bài tập.";
  let themeColor = "text-red-500";

  if (finalPercentage >= 90) {
    letterGrade = "A";
    stars = 3;
    performanceMessage = "Xuất sắc! Bé là học sinh xuất sắc, đạt điểm tối đa!";
    themeColor = "text-gela-green";
  } else if (finalPercentage >= 80) {
    letterGrade = "B";
    stars = 3;
    performanceMessage = "Tuyệt vời! Bé học rất tốt, đạt danh hiệu bé ngoan xuất sắc!";
    themeColor = "text-gela-green";
  } else if (finalPercentage >= 70) {
    letterGrade = "C";
    stars = 2;
    performanceMessage = "Rất tốt! Bé học khá giỏi, cố gắng phấn đấu thêm chút nữa nhé!";
    themeColor = "text-gela-gold";
  } else if (finalPercentage >= 50) {
    letterGrade = "D";
    stars = 2;
    performanceMessage = "Khá tốt! Bé đã đạt điểm trung bình khá, cần cố gắng hơn.";
    themeColor = "text-amber-500";
  }

  return {
    finalPercentage,
    letterGrade,
    stars,
    performanceMessage,
    themeColor,
  };
}
