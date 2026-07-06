import React from "react";
import { getAssignmentDetails, getStudentSubmission } from "@/features/assignments/queries";
import SubmissionForm from "@/features/assignments/components/submission-form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, Calendar, ShieldCheck, CheckCircle2, Bookmark, ArrowLeft } from "lucide-react";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/session";

export default async function AssignmentPage({
  params,
}: {
  params: Promise<{ assignmentId: string }>;
}) {
  const { assignmentId } = await params;
  const user = await requireUser();

  // 1. Fetch assignment details
  const assignment = await getAssignmentDetails(assignmentId);
  if (!assignment || !assignment.activity) {
    redirect("/courses");
  }

  // 2. Fetch submission if exists
  const submission = await getStudentSubmission(assignment.id, user.id);

  // Revalidate handler for client success trigger
  const handleSuccessAction = async () => {
    "use server";
    revalidatePath(`/assignments/${assignmentId}`);
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "Không giới hạn";
    return new Date(date).toLocaleDateString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Navigation Header */}
      <div className="flex items-center gap-4">
        <Link
          href={assignment.courseId ? `/courses/${assignment.courseId}` : "/courses"}
          className="p-3 bg-white hover:bg-gray-100 text-gray-600 rounded-2xl border border-gray-100 shadow-sm transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <span className="text-xs font-bold text-[#72bf44] uppercase tracking-wider">Bài tập về nhà</span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 leading-none mt-1">
            {assignment.activity.title} 📝
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Section: Instructions & Form / Submission Status */}
        <div className="lg:col-span-2 space-y-6">
          {/* Assignment Description */}
          <div className="bg-white rounded-[30px] border border-gray-100 p-6 md:p-8 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-800">Hướng dẫn làm bài:</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              {assignment.activity.description}
            </p>
            <div className="text-xs text-gray-400 border-t border-gray-50 pt-4 flex flex-wrap gap-4">
              <span className="flex items-center gap-1.5 font-semibold">
                <Calendar className="w-4 h-4 text-[#72bf44]" />
                Hạn nộp: {formatDate(assignment.dueDate)}
              </span>
              <span className="flex items-center gap-1.5 font-semibold">
                <Bookmark className="w-4 h-4 text-[#72bf44]" />
                Điểm tối đa: {assignment.maxGrade} điểm
              </span>
            </div>
          </div>

          {/* Submission State */}
          {submission ? (
            <div className="space-y-6">
              {/* Submitted Info */}
              <div className="bg-white rounded-[30px] border border-green-100 p-6 md:p-8 shadow-sm space-y-4 bg-gradient-to-br from-white to-green-50/5">
                <div className="flex items-center gap-3 border-b border-gray-50 pb-4">
                  <div className="p-2 bg-[#e8f5e1] text-[#72bf44] rounded-full">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800">Bài làm đã được nộp thành công!</h3>
                    <p className="text-xs text-gray-400 font-semibold">
                      Nộp vào lúc: {formatDate(submission.submittedAt)}
                    </p>
                  </div>
                </div>

                {submission.textResponse && (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-gray-400 uppercase">Nội dung ghi chú:</span>
                    <p className="text-sm font-semibold text-gray-700 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                      {submission.textResponse}
                    </p>
                  </div>
                )}

                {submission.files && submission.files.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-gray-400 uppercase block">Các tệp đã đính kèm:</span>
                    <div className="space-y-2">
                      {submission.files.map((file) => (
                        <div 
                          key={file.id} 
                          className="flex items-center gap-2 bg-gray-50 p-3.5 rounded-xl border border-gray-100 text-xs font-bold text-gray-700"
                        >
                          <FileText className="w-4 h-4 text-[#72bf44]" />
                          <span>{file.originalName}</span>
                          <span className="text-gray-400 font-semibold">
                            ({(file.fileSize / 1024).toFixed(0)} KB)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Teacher Grading & Feedback */}
              {submission.status === "graded" && (
                <div className="bg-[#ffd101]/10 border-2 border-[#ffd101] rounded-[30px] p-6 md:p-8 space-y-4 shadow-sm relative overflow-hidden">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-[#ffd101] text-gray-800 rounded-full shadow-sm">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-gray-800 text-lg">Điểm và Lời khuyên của Cô Giáo 👩‍🏫</h3>
                      <p className="text-xs text-gray-500 font-semibold">Bài làm đã được chấm điểm.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="bg-white/80 p-4 rounded-2xl border border-[#ffd101]/30 text-center sm:col-span-1">
                      <span className="text-[10px] font-bold text-gray-400 block uppercase">Điểm đạt được</span>
                      <span className="text-3xl font-black text-gray-800">
                        {submission.grade} <span className="text-xs text-gray-400">/ {assignment.maxGrade}</span>
                      </span>
                    </div>
                    
                    <div className="bg-white/80 p-4 rounded-2xl border border-[#ffd101]/30 sm:col-span-2 space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 block uppercase">Lời nhận xét của cô:</span>
                      <p className="text-sm font-bold text-gray-700 leading-relaxed italic">
                        {submission.feedback || "Con làm bài rất tốt, tiếp tục phát huy nhé!"}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <SubmissionForm
              assignmentId={assignment.id}
              maxFileSize={assignment.maxFileSize || 10 * 1024 * 1024}
              allowedFileTypes={assignment.allowedFileTypes || "*"}
              onSuccess={handleSuccessAction}
            />
          )}
        </div>

        {/* Right Section: Due dates / stats */}
        <div className="space-y-6">
          <div className="bg-white rounded-[30px] p-6 border border-gray-100 shadow-sm space-y-6">
            <h3 className="font-extrabold text-xl text-gray-800 border-b border-gray-50 pb-3">
              Trạng thái nộp bài
            </h3>

            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm font-semibold">
                <span className="text-gray-400">Tình trạng nộp bài:</span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  submission 
                    ? "bg-[#e8f5e1] text-[#5ea338]" 
                    : "bg-red-50 text-red-500"
                }`}>
                  {submission ? "Đã nộp bài" : "Chưa nộp bài"}
                </span>
              </div>

              <div className="flex justify-between items-center text-sm font-semibold">
                <span className="text-gray-400">Tình trạng chấm điểm:</span>
                <span className="text-gray-700 font-bold">
                  {submission?.status === "graded" ? "Đã chấm điểm" : "Chưa chấm điểm"}
                </span>
              </div>

              <div className="flex justify-between items-center text-sm font-semibold">
                <span className="text-gray-400">Hạn nộp bài:</span>
                <span className="text-gray-700 font-bold">
                  {assignment.dueDate ? new Date(assignment.dueDate).toLocaleDateString("vi-VN") : "Không giới hạn"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
