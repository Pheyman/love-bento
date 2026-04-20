import { supabase } from './supabase';
import * as ImageManipulator from 'expo-image-manipulator';

const BUCKET = 'dish-images';
const MAX_WIDTH = 1080;
const QUALITY = 0.8;

export async function uploadDishImage(
  uri: string,
  menuItemId: string
): Promise<string> {
  // Compress image
  const manipulated = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: MAX_WIDTH } }],
    { compress: QUALITY, format: ImageManipulator.SaveFormat.JPEG }
  );

  // Read as blob
  const response = await fetch(manipulated.uri);
  const blob = await response.blob();

  // Check size (should be <= 1MB after compression, but warn if not)
  if (blob.size > 1024 * 1024) {
    // Try more aggressive compression
    const recompressed = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 800 } }],
      { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
    );
    const reResponse = await fetch(recompressed.uri);
    const reBlob = await reResponse.blob();

    const fileName = `${menuItemId}_${Date.now()}.jpg`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(fileName, reBlob, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (error) {
      throw new Error('图片上传失败：' + error.message);
    }

    const { data: urlData } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(fileName);

    return urlData.publicUrl;
  }

  const fileName = `${menuItemId}_${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(fileName, blob, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (error) {
    throw new Error('图片上传失败：' + error.message);
  }

  const { data: urlData } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(fileName);

  return urlData.publicUrl;
}

export async function deleteDishImage(imageUrl: string): Promise<void> {
  try {
    // Extract path from public URL
    // URL format: https://xxx.supabase.co/storage/v1/object/public/dish-images/filename.jpg
    const url = new URL(imageUrl);
    const pathParts = url.pathname.split(`/storage/v1/object/public/${BUCKET}/`);

    if (pathParts.length < 2) {
      return; // Not a valid storage URL, silently ignore
    }

    const filePath = decodeURIComponent(pathParts[1]);
    await supabase.storage.from(BUCKET).remove([filePath]);
  } catch {
    // Silently ignore deletion errors (file may not exist)
  }
}
