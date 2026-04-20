import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '@/constants/colors';
import { CATEGORIES } from '@/constants/categories';
import { getMenuItem, updateMenuItem } from '@/lib/menu';
import { uploadDishImage, deleteDishImage } from '@/lib/storage';
import { MenuItem } from '@/types';

const CATEGORY_OPTIONS = CATEGORIES.filter((c) => c.key !== 'all');

export default function EditDishPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<MenuItem['category']>('main');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [item, setItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    if (id) {
      getMenuItem(id)
        .then((data) => {
          setItem(data);
          setName(data.name);
          setDescription(data.description || '');
          setPrice(data.price.toString());
          setCategory(data.category);
          setOriginalImageUrl(data.image_url);
        })
        .catch(() => {
          Alert.alert('错误', '菜品不存在');
          router.back();
        })
        .finally(() => setLoading(false));
    }
  }, [id]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim() || !item) {
      Alert.alert('提示', '请输入菜品名称');
      return;
    }
    if (!price || parseFloat(price) < 0) {
      Alert.alert('提示', '请输入有效价格');
      return;
    }

    setSaving(true);
    try {
      let newImageUrl = item.image_url;

      // If new image selected, upload and delete old one
      if (imageUri) {
        if (item.image_url) {
          await deleteDishImage(item.image_url).catch(() => {});
        }
        newImageUrl = await uploadDishImage(imageUri, item.id);
      }

      await updateMenuItem(item.id, {
        name: name.trim(),
        description: description.trim() || undefined,
        price: parseFloat(price),
        category,
        image_url: newImageUrl || undefined,
      });

      Alert.alert('', '修改成功', [
        { text: '确定', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      Alert.alert('修改失败', error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>编辑菜品</Text>
        <View style={styles.placeholder} />
      </View>

      <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} />
        ) : originalImageUrl ? (
          <Image source={{ uri: originalImageUrl }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.imagePlaceholderIcon}>📷</Text>
            <Text style={styles.imagePlaceholderText}>点击更换图片</Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.form}>
        <View style={styles.inputWrapper}>
          <Text style={styles.inputLabel}>菜品名称 *</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入菜品名称"
            placeholderTextColor={Colors.textSecondary}
            value={name}
            onChangeText={setName}
            maxLength={30}
          />
        </View>

        <View style={styles.inputWrapper}>
          <Text style={styles.inputLabel}>菜品描述</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="请输入菜品描述（选填）"
            placeholderTextColor={Colors.textSecondary}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            maxLength={200}
          />
        </View>

        <View style={styles.inputRow}>
          <View style={[styles.inputWrapper, styles.halfWidth]}>
            <Text style={styles.inputLabel}>价格 *</Text>
            <TextInput
              style={styles.input}
              placeholder="¥0"
              placeholderTextColor={Colors.textSecondary}
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={[styles.inputWrapper, styles.halfWidth]}>
            <Text style={styles.inputLabel}>分类 *</Text>
            <View style={styles.categoryContainer}>
              {CATEGORY_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.categoryChip,
                    category === opt.key && styles.categoryChipActive,
                  ]}
                  onPress={() =>
                    setCategory(opt.key as MenuItem['category'])
                  }
                >
                  <Text
                    style={[
                      styles.categoryText,
                      category === opt.key && styles.categoryTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, saving && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={saving}
        >
          <Text style={styles.submitButtonText}>
            {saving ? '保存中...' : '保存修改'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
  },
  backText: {
    fontSize: 16,
    color: Colors.primary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
  },
  placeholder: {
    width: 50,
  },
  imagePicker: {
    marginHorizontal: 16,
    aspectRatio: 3 / 2,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    borderRadius: 12,
  },
  imagePlaceholderIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  imagePlaceholderText: {
    color: Colors.textSecondary,
    fontSize: 16,
  },
  form: {
    paddingHorizontal: 16,
  },
  inputWrapper: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: Colors.surface,
    color: Colors.text,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 16,
  },
  halfWidth: {
    flex: 1,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  categoryTextActive: {
    color: Colors.white,
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
});
