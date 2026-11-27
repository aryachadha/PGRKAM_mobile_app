import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ErrorState } from './ErrorState';

/**
 * Top-level React Error Boundary to prevent unhandled UI crashes.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.fallback}>
          <ErrorState
            title="Screen failed to render"
            message={this.state.errorMessage}
            onRetry={this.handleReset}
            retryLabel="Reload View"
          />
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#F7F8FC',
  },
});
