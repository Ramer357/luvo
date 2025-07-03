import { useState } from 'react';

export function useHeartAnimation() {
  const [showHeartAnimation, setShowHeartAnimation] = useState(false);
  return { showHeartAnimation, setShowHeartAnimation };
}