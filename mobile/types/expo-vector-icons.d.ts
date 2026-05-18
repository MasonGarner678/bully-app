declare module '@expo/vector-icons/MaterialIcons' {
  import type { ComponentProps } from 'react';
  import type { TextProps } from 'react-native';
  import { Component } from 'react';

  export type MaterialIconsGlyph =
    | 'fitness-center'
    | 'attach-money'
    | 'school'
    | 'arrow-back'
    | 'arrow-forward'
    | 'circle'
    | string;

  export default class MaterialIcons extends Component<
    TextProps & { name: MaterialIconsGlyph; size?: number; color?: string }
  > {}
}
