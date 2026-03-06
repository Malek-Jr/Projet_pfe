package com.example.demo.controller;

import com.example.demo.model.Moto;
import com.example.demo.repository.MotoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/motos")
@CrossOrigin(origins = "*")
public class MotoController {

    @Autowired
    private MotoRepository motoRepository;

    @GetMapping
    public List<Moto> getAllMotos(@RequestParam(required = false) String search) {
        if (search != null && !search.isEmpty()) {
            return motoRepository.findByBrandContainingIgnoreCaseOrModelContainingIgnoreCase(search, search);
        }
        return motoRepository.findAll();
    }

    @PostMapping
    public Moto createMoto(@RequestBody Moto moto) {
        return motoRepository.save(moto);
    }

    @PutMapping("/{id}")
    public Moto updateMoto(@PathVariable String id, @RequestBody Moto motoDetails) {
        Moto moto = motoRepository.findById(id).orElseThrow();
        moto.setBrand(motoDetails.getBrand());
        moto.setModel(motoDetails.getModel());
        moto.setYear(motoDetails.getYear());
        moto.setColor(motoDetails.getColor());
        return motoRepository.save(moto);
    }

    @DeleteMapping("/{id}")
    public void deleteMoto(@PathVariable String id) {
        motoRepository.deleteById(id);
    }
}
