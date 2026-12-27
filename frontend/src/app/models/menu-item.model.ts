export interface MenuItem{
    itemId: number;
    name: string;
    description: string | null;
    price: number;
    category: string;
    imageUrl: string | null;
}