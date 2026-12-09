package com.lostlink.category;

import com.lostlink.category.dto.CategoryResponse;
import com.lostlink.category.entity.Category;
import com.lostlink.category.repository.CategoryRepository;
import com.lostlink.category.service.CategoryService;
import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryService categoryService;

    @Test
    void getAllCategories_returnsOrderedList() {
        Category cat = new Category();
        cat.setId(UUID.randomUUID());
        cat.setName("Electronics");
        cat.setSlug("electronics");

        when(categoryRepository.findAllByOrderByNameAsc()).thenReturn(List.of(cat));

        List<CategoryResponse> result = categoryService.getAllCategories();

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().name()).isEqualTo("Electronics");
        assertThat(result.getFirst().slug()).isEqualTo("electronics");
    }

    @Test
    void getCategoryById_whenMissing_throwsAppException() {
        UUID id = UUID.randomUUID();
        when(categoryRepository.findById(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> categoryService.getCategoryById(id))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.CATEGORY_NOT_FOUND);
    }
}
