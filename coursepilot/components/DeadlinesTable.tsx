import type { DeadlineType, ExtractResult } from "@/lib/types";

const TYPE_STYLES: Record<DeadlineType, string> = {
  assignment: "bg-blue-100 text-blue-800",
  exam: "bg-red-100 text-red-800",
  quiz: "bg-amber-100 text-amber-800",
  project: "bg-purple-100 text-purple-800",
  reading: "bg-slate-200 text-slate-700",
  other: "bg-gray-100 text-gray-700",
};

export function DeadlinesTable({ result }: { result: ExtractResult }) {
  if (result.items.length === 0) {
    return (
      <p className="rounded-xl border border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
        No deadlines found. Try pasting the schedule section of your syllabus.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-slate-500">
          <tr>
            <th className="px-4 py-3 font-semibold">Course</th>
            <th className="px-4 py-3 font-semibold">Title</th>
            <th className="px-4 py-3 font-semibold">Type</th>
            <th className="px-4 py-3 font-semibold">Due Date</th>
            <th className="px-4 py-3 font-semibold">Notes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {result.items.map((item, i) => (
            <tr key={i} className="hover:bg-slate-50">
              <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                {result.course || "—"}
              </td>
              <td className="px-4 py-3 font-medium text-slate-900">{item.title}</td>
              <td className="px-4 py-3">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${TYPE_STYLES[item.type]}`}
                >
                  {item.type}
                </span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                {item.dueDate === "unknown" ? (
                  <span className="text-slate-400">unknown</span>
                ) : (
                  item.dueDate
                )}
              </td>
              <td className="px-4 py-3 text-slate-600">{item.notes || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
