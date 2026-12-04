import { THRESHOLD } from '../store/mock';

export const dbColor = (db: number) => (db <= THRESHOLD ? '#8FC7B1' : db <= 45 ? '#F7B98F' : '#FF8A3D');
export const dbWord = (db: number) => (db <= THRESHOLD ? '조용해요' : db <= 45 ? '조금 들려요' : '크게 들려요');
