import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface User {
  id: number;
  email: string;
  fullName: string;
  language: string;
  created_at?: string;
}

interface AuthState {
  user: User | null;
  token: string | null; // 🔥 保留token字段用于兼容性，但不再依赖localStorage
  isAuthenticated: boolean;
  loading: boolean;
}

// 🔥 移除localStorage依赖，初始状态设为loading以等待认证检查完成
const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  loading: true, // 🔥 初始设为true，等待App.tsx完成认证检查
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    // 🔥 更新loginSuccess以适配cookie机制（不再需要token参数）
    loginSuccess: (state, action: PayloadAction<{ user: User; token?: string }>) => {
      state.user = action.payload.user;
      state.token = action.payload.token || 'cookie-based'; // 用于兼容性的占位符
      state.isAuthenticated = true;
      state.loading = false;
    },
    // 🔥 新增：仅设置认证状态（用于初始化检查）
    setAuthenticatedUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.token = 'cookie-based';
      state.isAuthenticated = true;
      state.loading = false;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.loading = false;
      // 🔥 移除localStorage操作，因为现在使用httpOnly cookie
      // cookie将通过后端API清除
    },
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
  },
});

export const { setLoading, loginSuccess, setAuthenticatedUser, logout, updateUser } = authSlice.actions;

export default authSlice.reducer;
