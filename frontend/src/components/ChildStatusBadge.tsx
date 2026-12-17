import type { ChildRequestStatus } from '../types';
import { CHILD_STATUS_META } from '../utils/format';

export default function ChildStatusBadge({ status }: { status: ChildRequestStatus }) {
  const meta = CHILD_STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.classes}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}
