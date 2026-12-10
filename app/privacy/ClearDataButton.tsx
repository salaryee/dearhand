'use client';

import { useState } from 'react';
import { clearLocalData } from '@/lib/dearhand';

export function ClearDataButton() {
  const [done, setDone] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        clearLocalData();
        setDone(true);
      }}
      className="btn btn-secondary mt-4"
    >
      {done ? '이 기기의 체험 기록을 지웠어요' : '이 기기의 체험 기록 지우기'}
    </button>
  );
}
