import axiosInstance from "./axiosInstance";

export const uploadFile = async (file) => {
    try {
        console.log('📤 Uploading file:', file.name);

        const formData = new FormData();
        formData.append('file', file);

        // Remove one /api - your axiosInstance already includes it
        const response = await axiosInstance.post("/upload/chat-file", formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            }
        });

        console.log('✅ File upload response:', response.data);
        return response.data;

    } catch (error) {
        console.error('❌ File upload error:', error);
        throw error;
    }
};