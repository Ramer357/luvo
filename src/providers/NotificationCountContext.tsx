import React, { createContext, useContext, useState, useEffect } from 'react';
import { NotificationService } from '@/api/notificationAPI';
import { supabase } from '@/lib/supabase';

interface NotificationCountContextType {
  unreadCount: number;
  setUnreadCount: (count: number) => void;
  refreshUnreadCount: () => Promise<void>;
  decrementCount: () => void;
  incrementCount: () => void;
}

const NotificationCountContext = createContext<NotificationCountContextType | undefined>(undefined);

export const NotificationCountProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Get current user
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
      }
    };
    getCurrentUser();
  }, []);

  const refreshUnreadCount = async () => {
    if (!currentUserId) return;
    
    try {
      const count = await NotificationService.getUnreadCount(currentUserId);
      setUnreadCount(count);
      console.log('📊 Refreshed unread count:', count);
    } catch (error) {
      console.error('❌ Error fetching unread count:', error);
    }
  };

  const decrementCount = () => {
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const incrementCount = () => {
    setUnreadCount(prev => prev + 1);
  };

  // Initial fetch
  useEffect(() => {
    if (currentUserId) {
      refreshUnreadCount();
    }
  }, [currentUserId]);

  // Real-time subscription
  useEffect(() => {
    if (!currentUserId) return;

    const subscription = NotificationService.subscribeToNotifications(
      currentUserId,
      (notification) => {
        console.log('🔔 New notification received, incrementing count');
        incrementCount();
      }
    );

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [currentUserId]);

  return (
    <NotificationCountContext.Provider value={{
      unreadCount,
      setUnreadCount,
      refreshUnreadCount,
      decrementCount,
      incrementCount,
    }}>
      {children}
    </NotificationCountContext.Provider>
  );
};

export const useNotificationCount = () => {
  const context = useContext(NotificationCountContext);
  if (!context) {
    throw new Error('useNotificationCount must be used within NotificationCountProvider');
  }
  return context;
};