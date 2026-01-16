import { apiService } from '../lib/api';

export const uploadService = {
  // Upload photo to Flask backend
  async uploadPhoto(file: File, sessionId?: string): Promise<{ session_id: string; photo_url: string }> {
    const formData = new FormData();
    formData.append('photo', file);
    if (sessionId) {
      formData.append('session_id', sessionId);
    }

    try {
      const response = await apiService.uploadPhoto(formData);
      if (response.data.success) {
        return {
          session_id: response.data.session_id,
          photo_url: response.data.photo_url
        };
      }
      throw new Error(response.data.error || 'Erreur lors de l\'envoi de la photo');
    } catch (error: any) {
      console.error('Photo upload error:', error);
      throw new Error(error.response?.data?.error || error.message || 'Erreur lors de l\'envoi de la photo');
    }
  },

  // Iris images are now handled by the eye_engine in the background
  // No need for client-side upload of iris RAW images
  async uploadIrisImages(_leftIrisFile: File, _rightIrisFile: File, _sessionId: string) {
    console.warn('uploadIrisImages is deprecated. Iris capture is handled via WebSocket.');
    return { leftUrl: '', rightUrl: '' };
  },

  // Delete file - now handled by citizen deletion on backend
  async deleteFile(_fileName: string) {
    console.warn('deleteFile is deprecated. Backend handles file management.');
  },
};