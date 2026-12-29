package com.restaurant;

import com.restaurant.model.MenuItem;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.service.MenuService;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class MenuServiceTest {
    private final MenuItemRepository repository = mock(MenuItemRepository.class);
    private final MenuService menu = new MenuService(repository);

    private MenuItem item(String name, String category) {
        MenuItem item = new MenuItem();
        item.setName(name);
        item.setCategory(category);
        return item;
    }

    @Test
    void returnsAllMenuItems() {
        List<MenuItem> items = List.of(item("Burger", "Mains"), item("Fries", "Sides"));
        when(repository.findAll()).thenReturn(items);

        assertEquals(items, menu.getMenu());
    }

    @Test
    void filtersByCategoryIgnoringCase() {
        MenuItem tea = item("Iced Tea", "Drinks");
        MenuItem shake = item("Strawberry Shake", "Drinks");
        when(repository.findAll()).thenReturn(List.of(tea, item("Fries", "Sides"), shake));

        assertEquals(List.of(tea, shake), menu.getMenuByCategory("drinks"));
    }

    @Test
    void returnsAnEmptyListWhenNoItemsMatch() {
        when(repository.findAll()).thenReturn(List.of(item("Fries", "Sides")));

        assertEquals(List.of(), menu.getMenuByCategory("Desserts"));
    }

    @Test
    void returnsMenuItemById() {
        MenuItem burger = item("Burger", "Mains");
        when(repository.findById(7L)).thenReturn(Optional.of(burger));

        assertEquals(burger, menu.getMenuItem(7L));
    }

    @Test
    void throwsWhenMenuItemIsMissing() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(NoSuchElementException.class, () -> menu.getMenuItem(99L));
    }
}
