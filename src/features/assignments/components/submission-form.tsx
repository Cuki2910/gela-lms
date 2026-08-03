"use client";

import React, { useState, useTransition } from "react";
import { CheckCircle2, FileText, Trash2, UploadCloud } from "lucide-react";
import { saveAssignmentDraft, submitAssignment } from "../actions";

interface SubmissionFormProps { assignmentId: string; maxFileSize: number; allowedFileTypes: string; submissionType: 'file' | 'text' | 'both'; initialText?: string; onSuccess: () => void; locale: string; }

export default function SubmissionForm({ assignmentId, maxFileSize, allowedFileTypes, submissionType, initialText = '', onSuccess, locale }: SubmissionFormProps) {
  const isEnglish = locale.startsWith("en");
  const copy = isEnglish
    ? { required: "Enter a response or attach a file.", error: "Could not submit the assignment.", success: "Assignment submitted!", successBody: "Your work has been saved and sent to your teacher. Wait for a grade and feedback.", title: "Your submission", intro: "Enter a response or attach assignment files below.", response: "Written response", responseHint: "Write your response or a note for your teacher here...", attachments: "Attachments (images, audio, documents)", drop: "Drop files here or click to select", support: "Supported", selected: "Selected files", submit: "Submit assignment", submitting: "Submitting..." }
    : { required: "H\u00e3y \u0111i\u1ec1n c\u00e2u tr\u1ea3 l\u1eddi ho\u1eb7c \u0111\u00ednh k\u00e8m t\u1ec7p b\u00e0i t\u1eadp.", error: "G\u1eb7p l\u1ed7i khi n\u1ed9p b\u00e0i t\u1eadp.", success: "N\u1ed9p b\u00e0i th\u00e0nh c\u00f4ng!", successBody: "B\u00e0i l\u00e0m \u0111\u00e3 \u0111\u01b0\u1ee3c l\u01b0u v\u00e0 g\u1eedi t\u1edbi gi\u00e1o vi\u00ean. H\u00e3y ch\u1edd \u0111i\u1ec3m v\u00e0 nh\u1eadn x\u00e9t.", title: "B\u00e0i l\u00e0m c\u1ee7a b\u1ea1n", intro: "\u0110i\u1ec1n c\u00e2u tr\u1ea3 l\u1eddi ho\u1eb7c \u0111\u00ednh k\u00e8m t\u1ec7p b\u00e0i t\u1eadp b\u00ean d\u01b0\u1edbi.", response: "C\u00e2u tr\u1ea3 l\u1eddi b\u1eb1ng ch\u1eef", responseHint: "Vi\u1ebft c\u00e2u tr\u1ea3 l\u1eddi ho\u1eb7c l\u1eddi nh\u1eafn cho gi\u00e1o vi\u00ean t\u1ea1i \u0111\u00e2y...", attachments: "T\u1ec7p \u0111\u00ednh k\u00e8m (h\u00ecnh \u1ea3nh, \u00e2m thanh, t\u00e0i li\u1ec7u)", drop: "K\u00e9o th\u1ea3 t\u1ec7p v\u00e0o \u0111\u00e2y ho\u1eb7c nh\u1ea5n \u0111\u1ec3 ch\u1ecdn", support: "H\u1ed7 tr\u1ee3", selected: "C\u00e1c t\u1ec7p \u0111\u00e3 ch\u1ecdn", submit: "N\u1ed9p b\u00e0i t\u1eadp", submitting: "\u0110ang g\u1eedi b\u00e0i..." };
  const [textResponse, setTextResponse] = useState(initialText);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isPending, startTransition] = useTransition();
  const [uploaded, setUploaded] = useState<string | null>(null);
  const removeFile = (index: number) => setAttachedFiles((files) => files.filter((_, currentIndex) => currentIndex !== index));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if ((submissionType === 'file' && (!attachedFiles.length || textResponse.trim())) || (submissionType === 'text' && (!textResponse.trim() || attachedFiles.length)) || (submissionType === 'both' && !textResponse.trim() && !attachedFiles.length)) return alert(copy.required);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("textResponse", textResponse);
      attachedFiles.forEach((file) => formData.append("files", file));
      const response = await submitAssignment(assignmentId, formData);
      if (!response.success) return alert(response.error || copy.error);
      setUploaded(response.receiptId ?? assignmentId);
      onSuccess();
    });
  };
  const saveDraft = () => startTransition(async () => {
    const formData = new FormData();
    formData.set("textResponse", textResponse);
    const response = await saveAssignmentDraft(assignmentId, formData);
    if (!response.success) return alert(response.error || copy.error);
    onSuccess();
  });
  if (uploaded) return <div className="bg-green-50 border border-green-100 rounded-[30px] p-8 text-center space-y-4"><div className="flex justify-center"><div className="w-16 h-16 bg-[#e8f5e1] rounded-full flex items-center justify-center text-[#72bf44]"><CheckCircle2 className="w-8 h-8 fill-white" /></div></div><h3 className="text-xl font-bold text-gray-800">{copy.success}</h3><p className="text-sm text-gray-600 max-w-sm mx-auto">{copy.successBody}</p><p className="font-mono text-xs text-gray-500">{isEnglish ? "Receipt" : "Mã biên nhận"}: {uploaded}</p></div>;
  return <form onSubmit={submit} className="bg-white rounded-[30px] border border-gray-100 p-6 md:p-8 shadow-md space-y-6"><div className="border-b border-gray-50 pb-3"><h3 className="font-extrabold text-lg text-gray-800">{copy.title}</h3><p className="text-xs text-gray-400 font-medium">{copy.intro}</p></div><div className={submissionType === 'file' ? 'hidden' : 'space-y-2'}><label htmlFor="response" className="text-sm font-bold text-gray-700 block">{copy.response}</label><textarea id="response" value={textResponse} onChange={(event) => setTextResponse(event.target.value)} placeholder={copy.responseHint} rows={4} className="w-full bg-gray-50 rounded-2xl border-2 border-gray-100 p-4 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-[#72bf44]/50 focus:border-[#72bf44] transition-all placeholder:text-gray-400" /></div><div className={submissionType === 'text' ? 'hidden' : 'space-y-4'}><label className="text-sm font-bold text-gray-700 block">{copy.attachments}</label><div className="relative border-2 border-dashed border-gray-200 hover:border-[#72bf44] bg-gray-50/50 hover:bg-[#e8f5e1]/10 rounded-2xl p-6 text-center cursor-pointer transition-all"><input type="file" multiple onChange={(event) => setAttachedFiles((files) => [...files, ...Array.from(event.currentTarget.files ?? [])])} accept={allowedFileTypes === "*" ? undefined : allowedFileTypes.split(",").map((type) => `.${type}`).join(",")} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" /><div className="space-y-2 flex flex-col items-center"><UploadCloud className="w-10 h-10 text-gray-400" /><div className="text-sm font-bold text-gray-700">{copy.drop}</div><div className="text-[11px] font-semibold text-gray-400">{copy.support}: {allowedFileTypes} ({(maxFileSize / (1024 * 1024)).toFixed(0)}MB)</div></div></div>{attachedFiles.length > 0 && <div className="space-y-2 pt-2"><span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">{copy.selected}</span><div className="space-y-2">{attachedFiles.map((file, index) => <div key={`${file.name}-${index}`} className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100 text-sm font-semibold"><div className="flex min-w-0 items-center gap-2 text-gray-700"><FileText className="w-4 h-4 shrink-0 text-[#72bf44]" /><span className="truncate">{file.name}</span><span className="shrink-0 text-xs text-gray-400">({(file.size / 1024).toFixed(0)} KB)</span></div><button type="button" onClick={() => removeFile(index)} className="text-red-500 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition-colors" aria-label={isEnglish ? "Remove file" : "Xóa tệp"}><Trash2 className="w-4 h-4" /></button></div>)}</div></div>}</div><div className="pt-4 border-t border-gray-50 flex justify-end gap-3"><button type="button" onClick={saveDraft} disabled={isPending} className="rounded-2xl border border-slate-200 px-5 font-bold text-slate-700 disabled:opacity-50">Save draft</button><button type="submit" disabled={isPending} className="w-full sm:w-auto h-14 px-8 bg-[#72bf44] hover:bg-[#5ea338] text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed">{isPending ? copy.submitting : copy.submit}</button></div></form>;
}