package com.example.demo.repository;

import com.example.demo.model.Moto;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MotoRepository extends MongoRepository<Moto, String> {
    List<Moto> findByBrandContainingIgnoreCaseOrModelContainingIgnoreCase(String brand, String model);
}
