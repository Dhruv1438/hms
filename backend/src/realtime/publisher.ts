export type Publisher = { roomsChanged(): void };

export const noopPublisher: Publisher = { roomsChanged() {} };
