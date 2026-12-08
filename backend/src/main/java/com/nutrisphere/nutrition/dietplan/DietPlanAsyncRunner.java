package com.nutrisphere.nutrition.dietplan;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Component
public class DietPlanAsyncRunner {

    @Async("nutrisphereTaskExecutor")
    public void runAsync(Runnable task) {
        task.run();
    }
}
