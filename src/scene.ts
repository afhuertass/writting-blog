import type { Story } from './types';

export class StoryScene {
  constructor(_container: HTMLElement, _stories: Story[]) {}
  setProgress(_progress: number): void {}
  setPointer(_x: number, _y: number): void {}
  resize(): void {}
  update(_delta: number): void {}
}
