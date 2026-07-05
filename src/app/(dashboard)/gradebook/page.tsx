import React from "react";
import { getStudentGradesSummary } from "@/features/gradebook/queries";
import GradeSummaryCard from "@/features/gradebook/components/grade-summary-card";
import { Award, Star } from "lucide-react";
import { requireUser } from "@/server/auth/session";

export default async function GradebookPage() {
  const user = await requireUser();
  const summaries = await getStudentGradesSummary(user.id);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-800 flex items-center gap-2">
            <Award className="text-[#72bf44] w-8 h-8" />
            Sổ Điểm Của Bé 🏆
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Bé hãy xem điểm số, số Sao Vàng nhận được và lời phê động viên của Thầy Cô nhé!
          </p>
        </div>
      </div>

      {summaries.length > 0 ? (
        <GradeSummaryCard summaries={summaries} />
      ) : (
        <div className="bg-white rounded-[30px] border border-gray-100 p-12 text-center shadow-sm max-w-lg mx-auto space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-400">
              <Star className="w-8 h-8" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-gray-800">Chưa có kết quả học tập</h3>
          <p className="text-sm text-gray-500">
            Con hãy hoàn thành bài kiểm tra hoặc nộp bài tập về nhà để bắt đầu tích lũy sao và nhận điểm số nhé!
          </p>
        </div>
      )}
    </div>
  );
}
