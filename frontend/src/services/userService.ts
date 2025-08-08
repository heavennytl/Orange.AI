import api from './api';

export interface UpdateLanguageResponse {
  message: string;
  language: string;
}

class UserService {
  /**
   * 更新当前用户的界面语言（需要已登录）
   */
  async updateLanguage(language: string): Promise<UpdateLanguageResponse> {
    const response = await api.put('/users/language', { language });
    return response.data;
  }
}

export const userService = new UserService();
export default userService;

