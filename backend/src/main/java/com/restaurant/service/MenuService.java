package com.restaurant.service;

import com.restaurant.model.MenuItem;
import com.restaurant.repository.MenuItemRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class MenuService {
    private final MenuItemRepository menuItemRepository;

    public MenuService(MenuItemRepository menuItemRepository) {
        this.menuItemRepository = menuItemRepository;
    }

    public List<MenuItem> getMenu() {
        return menuItemRepository.findAll();
    }

    public List<MenuItem> getMenuByCategory(String category) {
        return getMenu().stream()
                .filter(item -> item.getCategory().equalsIgnoreCase(category))
                .toList();
    }

    public MenuItem getMenuItem(Long itemId) {
        return menuItemRepository.findById(itemId)
                .orElseThrow(() -> new NoSuchElementException("Menu item not found"));
    }
}
