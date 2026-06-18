import axiosInstance from './axiosInstance';

export const fetchUserNote = async () => {
    try {
        console.log('🔄 [API] Fetching user note...');
        const response = await axiosInstance.get('/notes');
        console.log('✅ [API] Fetch response:', response.data);
        return response.data;
    } catch (error) {
        console.error('❌ [API] Error fetching user note:', error);
        if (error.response && error.response.status === 404) {
            return {
                success: true,
                data: { content: '' }
            };
        }
        throw error;
    }
};

export const saveUserNote = async (contentHtml) => {
    try {
        console.log('💾 [API] saveUserNote called');
        console.log('📝 [API] Parameter received - Type:', typeof contentHtml);
        console.log('📝 [API] Parameter received - Value:', contentHtml);
        console.log('📝 [API] Parameter received - Length:', contentHtml?.length);

        // Ensure content is never undefined
        const contentToSend = contentHtml || '';

        const payload = {
            content: contentToSend
        };

        console.log('📦 [API] Final payload being sent:', payload);

        const response = await axiosInstance.put('/notes', payload);
        console.log('✅ [API] Save response received:', response.data);
        return response.data;
    } catch (error) {
        console.error('❌ [API] Error saving user note:', error);
        console.error('❌ [API] Error response data:', error.response?.data);
        throw error;
    }
};