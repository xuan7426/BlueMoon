package com.bluemoon.vehicle.controller;
import com.bluemoon.vehicle.service.*; import com.bluemoon.vehicle.dto.*; import com.bluemoon.common.ApiResponse; import jakarta.validation.Valid; import org.springframework.http.HttpStatus; import org.springframework.web.bind.annotation.*; import java.util.*;
@RestController @RequestMapping("/api/vehicles") public class VehicleController {private final VehicleService s; public VehicleController(VehicleService s){this.s=s;}
 @GetMapping public ApiResponse<List<VehicleResponse>> search(@RequestParam(required=false) String q,@RequestParam(required=false) String type,@RequestParam(required=false) String status){return ApiResponse.ok(s.search(q,type,status));}
 @GetMapping("/{id}") public ApiResponse<VehicleResponse> get(@PathVariable Long id){return ApiResponse.ok(s.get(id));}
 @PostMapping @ResponseStatus(HttpStatus.CREATED) public ApiResponse<VehicleResponse> create(@Valid @RequestBody VehicleRequest x){return ApiResponse.ok("Đăng ký phương tiện thành công",s.create(x));}
 @PutMapping("/{id}") public ApiResponse<VehicleResponse> update(@PathVariable Long id,@Valid @RequestBody VehicleRequest x){return ApiResponse.ok(s.update(id,x));}
 @PatchMapping("/{id}/status") public ApiResponse<VehicleResponse> status(@PathVariable Long id,@RequestParam String value){return ApiResponse.ok(s.status(id,value));}
}
