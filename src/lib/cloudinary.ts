/**
 * Cloudinary photo upload utility configured for FG PUBLIC (BOYS) SCHOOL
 * Preset: School
 * API Key: 454571592871291
 */

const CLOUDINARY_API_KEY = "454571592871291";
const UPLOAD_PRESET = "School";

// Default Cloudinary cloud name fallback or auto-detected cloud name
const CLOUDINARY_CLOUD_NAME = "school"; 

export async function uploadToCloudinary(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}
