"use client";

import React, { useState, useTransition } from "react";
import { submitAssignment } from "../actions";
import { UploadCloud, CheckCircle2, FileText, Trash2, ArrowRight } from "lucide-react";

interface SubmissionFormProps {
  assignmentId: string;
  maxFileSize: number; // in bytes
  allowedFileTypes: string; // e.g. 'mp3,wav,pdf'
  onSuccess: () => void;
}

export default function SubmissionForm({
  assignmentId,
  maxFileSize,
  allowedFileTypes,
  onSuccess,
}: SubmissionFormProps) {
  const [textResponse, setTextResponse] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<Array<{ name: string; size: number; type: string }>>([]);
  const [isPending, startTransition] = useTransition();
  const [uploaded, setUploaded] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map((f) => ({
        name: f.name,
        size: f.size,
        type: f.type,
      }));
      setAttachedFiles([...attachedFiles, ...newFiles]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setAttachedFiles(attachedFiles.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (textResponse.trim() === "" && attachedFiles.length === 0) {
      alert("Con hãy điền câu trả lời hoặc đính kèm file bài tập nhé!");
      return;
    }

    startTransition(async () => {
      const res = await submitAssignment(assignmentId, textResponse, attachedFiles);
      if (res.success) {
        setUploaded(true);
        onSuccess();
      } else {
        alert(res.error || "Gặp lỗi khi nộp bài tập");
      }
    });
  };

  if (uploaded) {
    return (
      <div className="bg-green-50 border border-green-100 rounded-[30px] p-8 text-center space-y-4">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-[#e8f5e1] rounded-full flex items-center justify-center text-[#72bf44]">
            <CheckCircle2 className="w-8 h-8 fill-white" />
          </div>
        </div>
        <h3 className="text-xl font-bold text-gray-800">Nộp bài thành công! 🎉</h3>
        <p className="text-sm text-gray-600 max-w-sm mx-auto">
          Bài làm của con đã được lưu lại và gửi tới cô giáo. Bé hãy chờ điểm và lời khen của cô giáo nhé!
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-[30px] border border-gray-100 p-6 md:p-8 shadow-md space-y-6">
      <div className="border-b border-gray-50 pb-3">
        <h3 className="font-extrabold text-lg text-gray-800">
          Bài làm của con 📝
        </h3>
        <p className="text-xs text-gray-400 font-medium">
          Điền câu trả lời hoặc đính kèm tệp bài tập bên dưới.
        </p>
      </div>

      {/* Text Area */}
      <div className="space-y-2">
        <label htmlFor="response" className="text-sm font-bold text-gray-700 block">
          Câu trả lời bằng chữ:
        </label>
        <textarea
          id="response"
          value={textResponse}
          onChange={(e) => setTextResponse(e.target.value)}
          placeholder="Bé có thể viết câu trả lời hoặc lời nhắn gửi tới cô giáo tại đây nhé..."
          rows={4}
          className="w-full bg-gray-50 rounded-2xl border-2 border-gray-100 p-4 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-[#72bf44]/50 focus:border-[#72bf44] transition-all placeholder:text-gray-400"
        />
      </div>

      {/* File upload zone */}
      <div className="space-y-4">
        <label className="text-sm font-bold text-gray-700 block">
          File bài tập đính kèm (Hình ảnh, âm thanh, tài liệu):
        </label>

        {/* Drag Drop Area */}
        <div className="relative border-2 border-dashed border-gray-200 hover:border-[#72bf44] bg-gray-50/50 hover:bg-[#e8f5e1]/10 rounded-2xl p-6 text-center cursor-pointer transition-all">
          <input
            type="file"
            multiple
            onChange={handleFileChange}
            accept={allowedFileTypes === "*" ? undefined : allowedFileTypes.split(",").map(t => `.${t}`).join(",")}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="space-y-2 flex flex-col items-center">
            <UploadCloud className="w-10 h-10 text-gray-400" />
            <div className="text-sm font-bold text-gray-700">
              Kéo thả tệp vào đây hoặc nhấn để chọn
            </div>
            <div className="text-[11px] font-semibold text-gray-400">
              Hỗ trợ: {allowedFileTypes} (Tối đa {(maxFileSize / (1024 * 1024)).toFixed(0)}MB)
            </div>
          </div>
        </div>

        {/* Selected files list */}
        {attachedFiles.length > 0 && (
          <div className="space-y-2 pt-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
              Các tệp đã chọn:
            </span>
            <div className="space-y-2">
              {attachedFiles.map((file, idx) => (
                <div 
                  key={idx}
                  className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100 text-sm font-semibold"
                >
                  <div className="flex items-center gap-2 text-gray-700">
                    <FileText className="w-4 h-4 text-[#72bf44]" />
                    <span className="truncate max-w-xs">{file.name}</span>
                    <span className="text-xs text-gray-400">
                      ({(file.size / 1024).toFixed(0)} KB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(idx)}
                    className="text-red-500 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Submit button */}
      <div className="pt-4 border-t border-gray-50 flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="w-full sm:w-auto h-14 px-8 bg-[#72bf44] hover:bg-[#5ea338] text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? "Đang gửi bài..." : "Nộp bài tập 🚀"}
        </button>
      </div>
    </form>
  );
}
