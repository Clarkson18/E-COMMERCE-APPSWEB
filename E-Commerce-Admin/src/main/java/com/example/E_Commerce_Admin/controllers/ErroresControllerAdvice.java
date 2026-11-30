package com.example.E_Commerce_Admin.controllers;

import com.example.E_Commerce_Admin.service.RecursoNoEncontradoException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@ControllerAdvice
public class ErroresControllerAdvice {
    private final String tiendaUrl;

    public ErroresControllerAdvice(@Value("${app.tienda-url:http://localhost:8080}") String tiendaUrl) {
        this.tiendaUrl = tiendaUrl;
    }

    @ModelAttribute("tiendaUrl")
    public String tiendaUrl() {
        return tiendaUrl;
    }

    @ExceptionHandler(RecursoNoEncontradoException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String noEncontrado() {
        return "error/404";
    }
}
