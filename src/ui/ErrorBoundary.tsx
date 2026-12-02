/** If a screen crashes, show a plain way back instead of a blank page. */
import { Component, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { t } from '../i18n';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.error(e);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#F7F7F5' }}>
        <Text style={{ fontSize: 22, fontWeight: '600', color: '#0B0B0D', textAlign: 'center' }}>{t('error.title')}</Text>
        <Text style={{ fontSize: 16, color: '#4A4A52', marginTop: 8, textAlign: 'center' }}>{t('error.saved')}</Text>
        <Pressable onPress={() => this.setState({ failed: false })} accessibilityRole="button" style={{ marginTop: 20, minHeight: 48, paddingHorizontal: 24, borderRadius: 12, backgroundColor: '#5B8CFF', justifyContent: 'center' }}>
          <Text style={{ fontSize: 17, fontWeight: '600', color: '#0B0B0D' }}>{t('error.back')}</Text>
        </Pressable>
      </View>
    );
  }
}
