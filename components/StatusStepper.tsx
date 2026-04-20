import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { OrderStatus } from '@/types';

interface StatusStepperProps {
  status: OrderStatus;
}

const STEPS = [
  { key: 'pending', label: '待接单' },
  { key: 'cooking', label: '制作中' },
  { key: 'completed', label: '已完成' },
];

export function StatusStepper({ status }: StatusStepperProps) {
  const currentIndex = STEPS.findIndex((s) => s.key === status);

  return (
    <View style={styles.container}>
      {STEPS.map((step, index) => {
        const isCompleted = index < currentIndex;
        const isCurrent = index === currentIndex;
        const stepColor = isCompleted
          ? Colors.statusCompleted
          : isCurrent
          ? Colors.primary
          : Colors.border;

        return (
          <View key={step.key} style={styles.stepContainer}>
            <View style={[styles.dot, { backgroundColor: stepColor }]}>
              {isCompleted && <Text style={styles.checkMark}>✓</Text>}
            </View>
            <Text style={[styles.label, { color: stepColor }]}>{step.label}</Text>
            {index < STEPS.length - 1 && (
              <View
                style={[
                  styles.line,
                  {
                    backgroundColor:
                      index < currentIndex
                        ? Colors.statusCompleted
                        : Colors.border,
                  },
                ]}
              />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 16,
  },
  stepContainer: {
    alignItems: 'center',
    flex: 1,
    position: 'relative',
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkMark: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 8,
    textAlign: 'center',
  },
  line: {
    position: 'absolute',
    top: 14,
    left: '50%',
    width: '100%',
    height: 3,
    borderRadius: 2,
    zIndex: -1,
  },
});
