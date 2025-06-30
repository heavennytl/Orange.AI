import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { VideoTask } from '../types/video';

interface VideoState {
  tasks: VideoTask[];
  currentTask: VideoTask | null;
  loading: boolean;
  generating: boolean;
}

const initialState: VideoState = {
  tasks: [],
  currentTask: null,
  loading: false,
  generating: false,
};

export const videoSlice = createSlice({
  name: 'video',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setGenerating: (state, action: PayloadAction<boolean>) => {
      state.generating = action.payload;
    },
    setTasks: (state, action: PayloadAction<VideoTask[]>) => {
      state.tasks = action.payload;
    },
    addTask: (state, action: PayloadAction<VideoTask>) => {
      state.tasks.unshift(action.payload);
    },
    updateTask: (state, action: PayloadAction<VideoTask>) => {
      const index = state.tasks.findIndex(task => task.id === action.payload.id);
      if (index !== -1) {
        state.tasks[index] = action.payload;
      }
    },
    setCurrentTask: (state, action: PayloadAction<VideoTask | null>) => {
      state.currentTask = action.payload;
    },
  },
});

export const { 
  setLoading, 
  setGenerating, 
  setTasks, 
  addTask, 
  updateTask, 
  setCurrentTask 
} = videoSlice.actions;

export default videoSlice.reducer;
