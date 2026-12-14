
package com.bluemoon.search.controller;

import com.bluemoon.search.service.SearchService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class SearchController {

    private final SearchService searchService;

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping("/search")
    public Map<String, Object> globalSearch(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String categories
    ) {
        return searchService.search(keyword, categories);
    }
}
