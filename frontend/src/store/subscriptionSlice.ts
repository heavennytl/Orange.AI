import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { SubscriptionTier, SubscriptionStatus } from '../types/subscription';

interface SubscriptionState {
  currentTier: SubscriptionTier;
  status: SubscriptionStatus;
  remainingCredits: number;
  totalCredits: number;
  loading: boolean;
}

const initialState: SubscriptionState = {
  currentTier: SubscriptionTier.FREE,
  status: SubscriptionStatus.ACTIVE,
  remainingCredits: 0,
  totalCredits: 0,
  loading: false,
};

export const subscriptionSlice = createSlice({
  name: 'subscription',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    updateSubscription: (state, action: PayloadAction<Partial<SubscriptionState>>) => {
      Object.assign(state, action.payload);
    },
    updateCredits: (state, action: PayloadAction<{ remaining: number; total: number }>) => {
      state.remainingCredits = action.payload.remaining;
      state.totalCredits = action.payload.total;
    },
  },
});

export const { setLoading, updateSubscription, updateCredits } = subscriptionSlice.actions;

export default subscriptionSlice.reducer;
